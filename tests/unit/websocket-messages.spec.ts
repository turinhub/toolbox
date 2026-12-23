import { expect, test } from "@playwright/test";
import {
  createHistory,
  formatBytes,
  formatJson,
  MAX_ENTRIES,
  MAX_HISTORY_BYTES,
  MAX_MESSAGE_BYTES,
  PREVIEW_LENGTH,
  textBytes,
} from "@/lib/websocket-tester/messages";
import {
  defaultSettings,
  displayUrl,
  validateSettings,
} from "@/lib/websocket-tester/validation";

const settings = { ...defaultSettings, url: "wss://example.test/ws" };

test.describe("WebSocket 连接配置", () => {
  test("保留实际地址中的查询参数，只在展示时隐藏参数", () => {
    const url = settings.url + "?token=secret&channel=1";
    expect(displayUrl(url)).toBe(settings.url + "?…");
    expect(displayUrl(settings.url)).toBe(settings.url);
    expect(
      validateSettings({ ...settings, url: " " + url + " " }, true)
    ).toEqual({
      options: {
        url,
        protocols: [],
        timeoutMs: 10000,
        heartbeat: { enabled: false, intervalMs: 30000, text: "ping" },
        retry: { enabled: false, initialMs: 1000, maxAttempts: 5 },
      },
    });
  });

  test("限制协议，拒绝内嵌凭据、片段和无效地址", () => {
    for (const url of [
      "",
      "https://example.test",
      "/relative",
      "ws:///missing-host",
      "ws://example.test:99999",
      "ws://user:password@example.test",
      "wss://example.test/path#fragment",
      "wss://example.test/a b",
      "wss://example.test\\path",
    ]) {
      expect(validateSettings({ ...settings, url }, false), url).toEqual({
        field: "url",
        error: "badUrl",
      });
    }
    const local = { ...settings, url: "ws://127.0.0.1:8080/ws" };
    expect(validateSettings(local, true)).toEqual({
      field: "url",
      error: "secureOnly",
    });
    expect(validateSettings(local, false)).toHaveProperty(
      "options.url",
      local.url
    );
  });

  test("子协议按顺序去除空白并校验重复项、空项和非法字符", () => {
    expect(
      validateSettings({ ...settings, protocols: " chat.v1, chat-v2 " }, true)
    ).toHaveProperty("options.protocols", ["chat.v1", "chat-v2"]);
    for (const protocols of ["chat, chat", "chat,", "a b", "chat/v2"]) {
      expect(validateSettings({ ...settings, protocols }, true)).toEqual({
        field: "protocols",
        error: "badProtocols",
      });
    }
  });

  test("只校验已启用的心跳和重连选项，计时参数按秒转成毫秒", () => {
    const disabled = {
      ...settings,
      heartbeatInterval: "",
      retryInterval: "",
      maxAttempts: "",
    };
    expect(validateSettings(disabled, true)).toHaveProperty("options");
    const enabled = {
      ...settings,
      heartbeat: true,
      reconnect: true,
      heartbeatInterval: "1",
      retryInterval: "30",
      maxAttempts: "20",
    };
    expect(validateSettings(enabled, true)).toMatchObject({
      options: {
        heartbeat: { enabled: true, intervalMs: 1000 },
        retry: { enabled: true, initialMs: 30000, maxAttempts: 20 },
      },
    });
    for (const [field, value] of [
      ["timeout", "0"],
      ["timeout", "121"],
      ["heartbeatInterval", "1.5"],
      ["retryInterval", "31"],
      ["maxAttempts", "21"],
    ]) {
      expect(
        validateSettings({ ...enabled, [field]: value }, true)
      ).toMatchObject({
        field,
        error: "outOfRange",
      });
    }
    for (const heartbeatText of [
      "  ",
      "😀".repeat(MAX_MESSAGE_BYTES / 4 + 1),
    ]) {
      expect(validateSettings({ ...enabled, heartbeatText }, true)).toEqual({
        field: "heartbeatText",
        error: "badHeartbeat",
      });
    }
  });
});

test.describe("WebSocket 消息格式", () => {
  test("JSON 排版保留原始数字、重复键、字符串中的分隔符和转义", () => {
    const special = '"a\\\"b\\\\c\\n\\u2603 { [ ] , : }"';
    const data = '{"id":9007199254740993,"id":1.0e+3,"text":' + special + "}";
    expect(formatJson(data)).toBe(
      [
        "{",
        '  "id": 9007199254740993,',
        '  "id": 1.0e+3,',
        '  "text": ' + special,
        "}",
      ].join("\n")
    );
    expect(JSON.parse(formatJson("[true,null,{},[false,[]]]"))).toEqual([
      true,
      null,
      {},
      [false, []],
    ]);
    expect(formatJson("  -0  ")).toBe("-0");
  });

  test("拒绝无效、过深和排版后超过字节上限的 JSON", () => {
    expect(() => formatJson('{"id":}')).toThrow(SyntaxError);
    expect(() => formatJson("[".repeat(65) + "1" + "]".repeat(65))).toThrow(
      RangeError
    );
    const full = '["' + "😀".repeat((MAX_MESSAGE_BYTES - 4) / 4) + '"]';
    expect(textBytes(full)).toBe(MAX_MESSAGE_BYTES);
    expect(() => formatJson(full)).toThrow(RangeError);
  });
});

test.describe("WebSocket 消息记录", () => {
  test("按 UTF-8 计量流量，计入心跳和二进制，排除系统通知和错误", () => {
    const history = createHistory();
    history.append("system", "open");
    history.append("sent", "你😀");
    history.append("received", new Blob(["abc"]));
    history.append("heartbeat", "ping");
    history.append("received", new ArrayBuffer(2));
    history.append("error", "timeout");
    history.addRetry();
    const { entries, stats } = history.snapshot();
    expect(stats).toEqual({
      sent: 2,
      received: 2,
      bytes: 16,
      retries: 1,
      dropped: 0,
    });
    expect(entries[1]).toMatchObject({ text: "你😀", bytes: 7, binary: false });
    expect(entries[2]).toMatchObject({ text: "", bytes: 3, binary: true });
    expect(entries[4]).toMatchObject({ text: "", bytes: 2, binary: true });
    expect([formatBytes(7), formatBytes(1536), formatBytes(1048576)]).toEqual([
      "7 B",
      "1.5 KiB",
      "1.0 MiB",
    ]);
  });

  test("超大文本只保留预览，保留完整字节统计，截断不拆开 emoji", () => {
    const history = createHistory();
    const prefix = "x".repeat(PREVIEW_LENGTH - 1);
    const data = prefix + "😀" + "y".repeat(MAX_MESSAGE_BYTES);
    history.append("received", data);
    const { entries, stats } = history.snapshot();
    expect(entries[0]).toMatchObject({
      text: prefix,
      truncated: true,
      bytes: textBytes(data),
    });
    expect(stats.bytes).toBe(textBytes(data));
  });

  test("超出记录条数时淘汰最早项，清空不影响既有快照", () => {
    const history = createHistory();
    for (let i = 0; i <= MAX_ENTRIES; i++)
      history.append("received", String(i));
    const before = history.snapshot();
    history.clear();
    expect(before.entries).toHaveLength(MAX_ENTRIES);
    expect(before.entries[0].text).toBe("1");
    expect(before.stats).toMatchObject({
      received: MAX_ENTRIES + 1,
      dropped: 1,
    });
    expect(history.snapshot()).toEqual(createHistory().snapshot());
  });

  test("按保留内容的字节数限制历史，淘汰记录不扣减累计流量", () => {
    const history = createHistory();
    const full = "😀".repeat(MAX_MESSAGE_BYTES / 4);
    for (let i = 0; i < MAX_HISTORY_BYTES / MAX_MESSAGE_BYTES; i++)
      history.append("sent", full);
    expect(history.snapshot().stats.dropped).toBe(0);
    history.append("received", "x");
    const { entries, stats } = history.snapshot();
    expect(entries[0].truncated).toBe(false);
    expect(entries.at(-1)?.text).toBe("x");
    expect(stats).toMatchObject({ dropped: 1, bytes: MAX_HISTORY_BYTES + 1 });
  });
});
