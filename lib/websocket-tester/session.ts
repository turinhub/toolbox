import { MAX_MESSAGE_BYTES } from "./messages";

export interface ConnectionOptions {
  url: string;
  protocols: string[];
  timeoutMs: number;
  retry: { enabled: boolean; initialMs: number; maxAttempts: number };
  heartbeat: { enabled: boolean; intervalMs: number; text: string };
}

export type SessionStatus =
  "idle" | "connecting" | "open" | "closing" | "closed" | "failed" | "retrying";

export interface SessionSnapshot {
  status: SessionStatus;
  url?: string;
  protocol?: string;
  openedAt?: number;
  handshakeMs?: number;
  closeCode?: number;
  closeReason?: string;
  error?: "timeout" | "connection" | "invalid" | "send";
  retryAt?: number;
  attempt: number;
}

type Socket = Pick<
  WebSocket,
  | "url"
  | "protocol"
  | "readyState"
  | "bufferedAmount"
  | "onopen"
  | "onmessage"
  | "onclose"
  | "onerror"
  | "send"
  | "close"
>;

interface SessionOptions {
  onState: (state: SessionSnapshot) => void;
  onMessage: (
    kind: "sent" | "received" | "heartbeat",
    data: string | Blob | ArrayBuffer
  ) => void;
  createSocket?: (url: string, protocols: string[]) => Socket;
  now?: () => number;
  setTimer?: (callback: () => void, milliseconds: number) => unknown;
  clearTimer?: (handle: unknown) => void;
}

const STABLE_MS = 30_000;
const MAX_RETRY_DELAY_MS = 30_000;
const RETRYABLE_CLOSE_CODES = new Set([1001, 1006, 1011, 1012, 1013, 1014]);
const SOCKET_OPEN = 1;

export function createSession({
  onState,
  onMessage,
  createSocket = (url, protocols) => new WebSocket(url, protocols),
  now = Date.now,
  setTimer = (callback, delay) => setTimeout(callback, delay),
  clearTimer = handle => clearTimeout(handle as ReturnType<typeof setTimeout>),
}: SessionOptions) {
  let state: SessionSnapshot = { status: "idle", attempt: 0 };
  let disposed = false;
  let socket: Socket | null = null;
  let timer: unknown;

  function publish(snapshot: SessionSnapshot) {
    state = snapshot;
    onState(snapshot);
  }

  // 握手、心跳、等待重连和等待关闭互斥，切换阶段时撤销上一阶段的计时。
  function cancelTimer() {
    if (timer !== undefined) clearTimer(timer);
    timer = undefined;
  }

  function schedule(delay: number, callback: () => void) {
    cancelTimer();
    const handle = setTimer(() => {
      if (timer !== handle) return;
      timer = undefined;
      callback();
    }, delay);
    timer = handle;
  }

  function release() {
    cancelTimer();
    const active = socket;
    socket = null;
    if (!active) return;
    active.onopen = active.onmessage = active.onclose = active.onerror = null;
    if (active.readyState <= SOCKET_OPEN) active.close();
  }

  function send(text: string, kind: "sent" | "heartbeat" = "sent") {
    if (state.status !== "open" || socket?.readyState !== SOCKET_OPEN)
      return false;
    if (socket.bufferedAmount >= MAX_MESSAGE_BYTES) return "busy" as const;
    try {
      socket.send(text);
    } catch {
      release();
      publish({ ...state, status: "failed", error: "send" });
      return false;
    }
    onMessage(kind, text);
    return true;
  }

  function start(options: ConnectionOptions, attempt: number) {
    const { url, protocols, timeoutMs, retry, heartbeat } = options;
    const startedAt = now();
    let ws: Socket;
    try {
      ws = createSocket(url, protocols);
    } catch {
      publish({ url, attempt, status: "failed", error: "invalid" });
      return;
    }
    socket = ws;

    // 以当前实例标识会话，上一条连接的迟到事件不能改动新连接或定时器。
    function finish(error?: "timeout" | "connection", event?: CloseEvent) {
      if (socket !== ws) return;
      release();
      const result = {
        ...state,
        closeCode: event?.code,
        closeReason: event?.reason,
        error,
      };
      if (!error) {
        publish({ ...result, status: "closed" });
        return;
      }

      const stable =
        state.openedAt !== undefined && now() - state.openedAt >= STABLE_MS;
      const retries = stable ? 0 : attempt;
      if (
        !retry.enabled ||
        retries >= retry.maxAttempts ||
        (event && !RETRYABLE_CLOSE_CODES.has(event.code))
      ) {
        publish({ ...result, status: "failed" });
        return;
      }
      const delay = Math.min(
        retry.initialMs * 2 ** retries,
        MAX_RETRY_DELAY_MS
      );
      schedule(delay, () => start(options, retries + 1));
      publish({
        ...result,
        status: "retrying",
        retryAt: now() + delay,
        attempt: retries + 1,
      });
    }

    function beat() {
      // 缓冲区积压只跳过本次心跳，下一个周期再尝试。
      if (socket !== ws || send(heartbeat.text, "heartbeat") === false) return;
      if (socket === ws && state.status === "open")
        schedule(heartbeat.intervalMs, beat);
    }

    ws.onopen = () => {
      if (socket !== ws || state.status !== "connecting") return;
      cancelTimer();
      if (heartbeat.enabled) schedule(heartbeat.intervalMs, beat);
      const openedAt = now();
      publish({
        url: ws.url,
        protocol: ws.protocol,
        attempt,
        status: "open",
        openedAt,
        handshakeMs: Math.max(0, openedAt - startedAt),
      });
    };
    ws.onmessage = event => {
      if (socket === ws && state.status === "open")
        onMessage("received", event.data);
    };
    ws.onclose = event => {
      const normal =
        state.status === "closing" ||
        event.code === 1000 ||
        event.code === 1005;
      finish(normal ? undefined : "connection", event);
    };
    ws.onerror = () => {
      // 浏览器通常紧接着发出 close，优先保留它携带的关闭代码和原因。
      if (socket === ws && state.status !== "closing") {
        schedule(0, () => finish("connection"));
      }
    };
    schedule(timeoutMs, () => finish("timeout"));
    publish({ url, attempt, status: "connecting" });
  }

  return {
    connect(options: ConnectionOptions) {
      if (disposed) return;
      release();
      start(
        {
          ...options,
          protocols: [...options.protocols],
          heartbeat: { ...options.heartbeat },
          retry: { ...options.retry },
        },
        0
      );
    },
    send(text: string) {
      return send(text);
    },
    disconnect() {
      if (disposed || state.status === "closing") return;
      if (state.status === "open" && socket) {
        const ws = socket;
        schedule(3_000, () => {
          release();
          publish({ ...state, status: "closed" });
        });
        publish({ ...state, status: "closing" });
        ws.close(1000);
      } else if (state.status === "connecting" || state.status === "retrying") {
        release();
        publish({ url: state.url, status: "closed", attempt: state.attempt });
      }
    },
    dispose() {
      disposed = true;
      release();
    },
  };
}
