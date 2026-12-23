import { expect, test } from "@playwright/test";
import {
  createSession,
  type ConnectionOptions,
  type SessionSnapshot,
} from "@/lib/websocket-tester/session";

const options: ConnectionOptions = {
  url: "wss://a.example/ws",
  protocols: ["chat"],
  timeoutMs: 10_000,
  retry: { enabled: true, initialMs: 1_000, maxAttempts: 2 },
  heartbeat: { enabled: false, intervalMs: 5_000, text: "ping" },
};

class FakeSocket {
  readyState = 0;
  bufferedAmount = 0;
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror: (() => void) | null = null;
  onclose: ((event: { code: number; reason: string }) => void) | null = null;
  sent: string[] = [];

  constructor(
    public url: string,
    public protocol: string
  ) {}

  open() {
    this.readyState = 1;
    this.onopen?.();
  }

  send(text: string) {
    this.sent.push(text);
  }

  close() {
    this.readyState = 2;
  }

  finish(code = 1006, reason = "") {
    this.readyState = 3;
    this.onclose?.({ code, reason });
  }
}

function setup() {
  let time = 1_700_000_000_000;
  const now = () => time;
  const timers = new Set<{ at: number; callback: () => void }>();
  function tick(ms: number) {
    const end = time + ms;
    for (;;) {
      const next = [...timers].sort((a, b) => a.at - b.at)[0];
      if (!next || next.at > end) break;
      timers.delete(next);
      time = next.at;
      next.callback();
    }
    time = end;
  }
  const sockets: FakeSocket[] = [];
  const states: SessionSnapshot[] = [];
  const messages: unknown[] = [];
  const session = createSession({
    now,
    setTimer(callback, ms) {
      const timer = { at: time + ms, callback };
      timers.add(timer);
      return timer;
    },
    clearTimer(timer) {
      for (const pending of timers) {
        if (timer === pending) timers.delete(pending);
      }
    },
    createSocket(url, protocols) {
      if (!url) throw new Error("Invalid URL");
      const ws = new FakeSocket(url, protocols[0]);
      sockets.push(ws);
      return ws;
    },
    onState: state => states.push(state),
    onMessage: (kind, data) => messages.push([kind, data]),
  });
  return {
    session,
    states,
    state: () => states.at(-1)!,
    sockets,
    messages,
    timers,
    tick,
    now,
  };
}

test("握手成功后收发消息，主动断开立即禁发并终止心跳", () => {
  const { session, sockets, messages, state, timers, tick, now } = setup();
  session.connect({
    ...options,
    heartbeat: { ...options.heartbeat, enabled: true },
  });
  const ws = sockets[0];
  expect(session.send("early")).toBe(false);
  tick(126);
  ws.open();
  expect(state()).toMatchObject({
    status: "open",
    url: options.url,
    protocol: "chat",
    handshakeMs: 126,
    openedAt: now(),
  });
  expect(session.send("hello")).toBe(true);
  ws.onmessage!({ data: "world" });
  const bytes = new ArrayBuffer(3);
  ws.onmessage!({ data: bytes });
  tick(10_001);
  expect(ws.sent).toEqual(["hello", "ping", "ping"]);
  expect(messages).toEqual([
    ["sent", "hello"],
    ["received", "world"],
    ["received", bytes],
    ["heartbeat", "ping"],
    ["heartbeat", "ping"],
  ]);
  session.disconnect();
  expect(state().status).toBe("closing");
  expect(session.send("late")).toBe(false);
  ws.finish(1006);
  expect(state().status).toBe("closed");
  expect(timers.size).toBe(0);
  tick(60_000);
  expect(sockets).toHaveLength(1);
  expect(ws.sent).toHaveLength(3);
});

test("待发送数据达到 1 MiB 时拒绝手动发送并跳过心跳，缓冲区恢复后继续", () => {
  const { session, sockets, messages, tick } = setup();
  session.connect({
    ...options,
    heartbeat: { ...options.heartbeat, enabled: true },
  });
  const ws = sockets[0];
  ws.open();
  ws.bufferedAmount = 1024 * 1024;
  expect(session.send("busy")).toBe("busy");
  tick(options.heartbeat.intervalMs);
  expect(ws.sent).toEqual([]);
  expect(messages).toEqual([]);
  ws.bufferedAmount--;
  tick(options.heartbeat.intervalMs);
  expect(session.send("ok")).toBe(true);
  expect(ws.sent).toEqual(["ping", "ok"]);
  expect(messages).toEqual([
    ["heartbeat", "ping"],
    ["sent", "ok"],
  ]);
  session.dispose();
});

test("切换服务器后忽略旧回调，重连不重放业务消息", () => {
  const { session, sockets, state, messages, tick } = setup();
  session.connect(options);
  const a = sockets[0];
  const stale = {
    open: a.onopen!,
    message: a.onmessage!,
    close: a.onclose!,
    error: a.onerror!,
  };
  a.open();
  session.connect({ ...options, url: "wss://b.example/" });
  expect(a.readyState).toBe(2);
  expect(session.send("early")).toBe(false);
  const b = sockets[1];
  b.open();
  stale.open();
  stale.error();
  stale.close({ code: 1006, reason: "old" });
  stale.message({ data: "old" });
  tick(15_000);
  expect(state()).toMatchObject({ url: b.url, status: "open" });
  expect(session.send("once")).toBe(true);
  b.finish(1012, "restart");
  tick(1_000);
  sockets[2].open();
  expect(sockets.map(socket => socket.sent)).toEqual([[], ["once"], []]);
  expect(messages).toEqual([["sent", "once"]]);
});

test("握手超时释放旧连接，取消等待重连或握手不会再启动连接", () => {
  const { session, sockets, timers, state, tick, now } = setup();
  session.connect(options);
  tick(options.timeoutMs);
  expect(state()).toMatchObject({
    status: "retrying",
    attempt: 1,
    error: "timeout",
    retryAt: now() + 1_000,
  });
  expect(sockets[0].readyState).toBe(2);
  session.disconnect();
  tick(10_000);
  expect(state().status).toBe("closed");
  expect(sockets).toHaveLength(1);
  session.connect(options);
  session.disconnect();
  expect(timers.size).toBe(0);
  expect(sockets[1].readyState).toBe(2);
  expect(state().status).toBe("closed");
});

test("error 和 close 只触发一次重试，短暂成功不能绕过上限", () => {
  const { session, sockets, states, state, timers, tick, now } = setup();
  session.connect(options);
  sockets[0].onerror!();
  sockets[0].finish(1011, "overloaded");
  expect(state()).toMatchObject({
    status: "retrying",
    attempt: 1,
    closeCode: 1011,
    closeReason: "overloaded",
  });
  expect(states.map(s => s.status)).toEqual(["connecting", "retrying"]);
  tick(999);
  expect(sockets).toHaveLength(1);
  tick(1);
  sockets[1].open();
  tick(29_999);
  sockets[1].finish();
  expect(state()).toMatchObject({
    status: "retrying",
    attempt: 2,
    retryAt: now() + 2_000,
  });
  tick(2_000);
  sockets[2].open();
  sockets[2].finish();
  expect(state()).toMatchObject({
    status: "failed",
    attempt: 2,
    error: "connection",
  });
  expect(timers.size).toBe(0);
  expect(sockets).toHaveLength(3);
});

test("退避延迟不超过 30 秒，连接稳定后重置重试次数", () => {
  const { session, sockets, state, tick, now } = setup();
  session.connect({
    ...options,
    retry: { ...options.retry, initialMs: 20_000 },
  });
  sockets[0].finish();
  tick(20_000);
  sockets[1].finish();
  expect(state().retryAt).toBe(now() + 30_000);
  tick(30_000);
  sockets[2].open();
  tick(30_000);
  sockets[2].finish();
  expect(state()).toMatchObject({
    status: "retrying",
    attempt: 1,
    retryAt: now() + 20_000,
  });
  session.dispose();
});

test("正常关闭、策略拒绝和无效地址均不会重试", () => {
  const { session, sockets, timers, state } = setup();
  session.connect({ ...options, url: "" });
  expect(state()).toMatchObject({ status: "failed", error: "invalid" });
  session.connect(options);
  sockets[0].open();
  sockets[0].finish(1000, "bye");
  expect(state()).toMatchObject({
    status: "closed",
    closeCode: 1000,
    closeReason: "bye",
  });
  session.connect(options);
  sockets[1].onerror!();
  sockets[1].finish(1008, "policy");
  expect(state()).toMatchObject({
    status: "failed",
    closeCode: 1008,
    closeReason: "policy",
  });
  expect(timers.size).toBe(0);
});

test("关闭自动重连后，超时和发送失败均停止并可手动恢复", () => {
  const { session, sockets, messages, state, timers, tick } = setup();
  const noRetry = { ...options, retry: { ...options.retry, enabled: false } };
  session.connect(noRetry);
  tick(options.timeoutMs);
  expect(state()).toMatchObject({ status: "failed", error: "timeout" });
  session.connect(noRetry);
  sockets[1].open();
  sockets[1].send = () => {
    throw new Error("send failed");
  };
  expect(session.send("lost")).toBe(false);
  expect(messages).toEqual([]);
  expect(state()).toMatchObject({ status: "failed", error: "send" });
  expect(timers.size).toBe(0);
});

test("未收到 close 事件也能结束异常连接和主动断开", () => {
  const { session, sockets, state, timers, tick } = setup();
  session.connect(options);
  sockets[0].onerror!();
  tick(1_000);
  expect(state()).toMatchObject({ status: "connecting", attempt: 1 });
  sockets[1].open();
  session.disconnect();
  tick(3_000);
  expect(state().status).toBe("closed");
  expect(timers.size).toBe(0);
  expect(sockets[1].onmessage).toBeNull();
});

test("等待重连时外部表单变化不影响原连接快照", () => {
  const { session, sockets, tick } = setup();
  const input = {
    ...options,
    protocols: ["chat"],
    heartbeat: { ...options.heartbeat, enabled: true },
  };
  session.connect(input);
  sockets[0].finish();
  input.url = "wss://b.example/";
  input.protocols[0] = "other";
  input.heartbeat.text = "do not send";
  tick(1_000);
  sockets[1].open();
  tick(5_000);
  expect(sockets[1].url).toBe(options.url);
  expect(sockets[1].protocol).toBe("chat");
  expect(sockets[1].sent).toEqual(["ping"]);
  session.dispose();
});

test("释放后所有计时器和旧连接事件失效", () => {
  const { session, sockets, states, timers, tick } = setup();
  session.connect({
    ...options,
    heartbeat: { ...options.heartbeat, enabled: true },
  });
  sockets[0].open();
  const staleClose = sockets[0].onclose!;
  session.dispose();
  expect(timers.size).toBe(0);
  expect(sockets[0].readyState).toBe(2);
  staleClose({ code: 1006, reason: "" });
  session.connect(options);
  expect(session.send("late")).toBe(false);
  tick(60_000);
  expect(sockets).toHaveLength(1);
  expect(states.map(s => s.status)).toEqual(["connecting", "open"]);
});
