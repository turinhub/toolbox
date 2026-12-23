export const MAX_MESSAGE_BYTES = 1024 * 1024;
export const MAX_HISTORY_BYTES = 10 * MAX_MESSAGE_BYTES;
export const MAX_ENTRIES = 1000;
export const PAGE_SIZE = 50;
export const PREVIEW_LENGTH = 500;

export function previewText(text: string) {
  const prefix = text.slice(0, PREVIEW_LENGTH).replace(/[\uD800-\uDBFF]$/, "");
  // 复制预览，避免短子串继续引用超大消息的底层字符串。
  return Array.from(prefix).join("");
}
export const MESSAGE_KINDS = [
  "sent",
  "received",
  "heartbeat",
  "system",
  "error",
] as const;
export type MessageKind = (typeof MESSAGE_KINDS)[number];
export type Entry = {
  id: number;
  at: number;
  kind: MessageKind;
  bytes: number;
  text: string;
  binary: boolean;
  truncated: boolean;
};

export function textBytes(text: string) {
  return new Blob([text]).size;
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < MAX_MESSAGE_BYTES) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${(bytes / MAX_MESSAGE_BYTES).toFixed(1)} MiB`;
}

// 先校验，再只修改字符串外的空白。保留大整数、重复键和原始转义。
export function formatJson(text: string): string {
  JSON.parse(text);
  let depth = 0;
  let output = "";
  const newline = () => "\n" + "  ".repeat(depth);
  for (const match of text.matchAll(
    /"(?:[^"\\]|\\.)*"|\{\s*\}|\[\s*\]|[{}[\],:]|[^"\s{}[\],:]+/g
  )) {
    const token = match[0];
    if (token === "{" || token === "[") {
      if (++depth > 64) throw new RangeError();
      output += token + newline();
    } else if (token === "}" || token === "]") {
      depth--;
      output += newline() + token;
    } else if (token === ",") {
      output += "," + newline();
    } else if (token === ":") {
      output += ": ";
    } else {
      output += token;
    }
    if (output.length > MAX_MESSAGE_BYTES) throw new RangeError();
  }
  if (textBytes(output) > MAX_MESSAGE_BYTES) throw new RangeError();
  return output;
}

export function createHistory() {
  let sequence = 0;
  const entries: Entry[] = [];
  const counters = () => ({
    sent: 0,
    received: 0,
    bytes: 0,
    retries: 0,
    dropped: 0,
  });
  let stats = counters();
  let retained = 0;
  return {
    snapshot: () => ({ entries: [...entries], stats: { ...stats } }),
    clear() {
      entries.length = 0;
      retained = 0;
      stats = counters();
    },
    addRetry() {
      stats.retries++;
    },
    append(kind: MessageKind, data: string | Blob | ArrayBuffer) {
      const binary = typeof data !== "string";
      const bytes =
        typeof data === "string"
          ? textBytes(data)
          : data instanceof Blob
            ? data.size
            : data.byteLength;
      const truncated = !binary && bytes > MAX_MESSAGE_BYTES;
      const text = binary ? "" : truncated ? previewText(data) : data;
      if (kind === "received" || kind === "sent" || kind === "heartbeat") {
        stats[kind === "received" ? "received" : "sent"]++;
        stats.bytes += bytes;
      }
      const entry = {
        id: ++sequence,
        at: Date.now(),
        kind,
        text,
        bytes,
        truncated,
        binary,
      };
      entries.push(entry);
      retained += binary ? 0 : truncated ? textBytes(text) : bytes;
      while (entries.length > MAX_ENTRIES || retained > MAX_HISTORY_BYTES) {
        const oldest = entries.shift()!;
        retained -= oldest.binary
          ? 0
          : oldest.truncated
            ? textBytes(oldest.text)
            : oldest.bytes;
        stats.dropped++;
      }
    },
  };
}
