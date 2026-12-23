import type { ConnectionOptions } from "./session";
import { MAX_MESSAGE_BYTES, textBytes } from "./messages";

export const defaultSettings = {
  url: "",
  protocols: "",
  timeout: "10",
  heartbeat: false,
  heartbeatText: "ping",
  heartbeatInterval: "30",
  reconnect: false,
  retryInterval: "1",
  maxAttempts: "5",
};

export type Settings = typeof defaultSettings;
export const ranges = {
  timeout: [1, 120],
  heartbeatInterval: [1, 3600],
  retryInterval: [1, 30],
  maxAttempts: [1, 20],
} as const;

export function displayUrl(url: string) {
  return url.replace(/\?.*$/, "?…");
}

export function validateSettings(settings: Settings, secure: boolean) {
  const raw = settings.url.trim();
  const invalidAddress = { field: "url", error: "badUrl" } as const;
  if (!/^wss?:\/\/[^/]/i.test(raw) || /[\s\\#]/.test(raw))
    return invalidAddress;
  let endpoint: URL;
  try {
    endpoint = new URL(raw);
  } catch {
    return invalidAddress;
  }
  if (endpoint.username || endpoint.password) return invalidAddress;
  if (secure && endpoint.protocol === "ws:") {
    return { field: "url", error: "secureOnly" } as const;
  }

  const protocols = settings.protocols.trim()
    ? settings.protocols.split(",").map(item => item.trim())
    : [];
  if (
    new Set(protocols).size !== protocols.length ||
    protocols.some(item => !/^[!#$%&'*+.^_\x60|~a-zA-Z0-9-]+$/.test(item))
  ) {
    return { field: "protocols", error: "badProtocols" } as const;
  }
  for (const field of Object.keys(ranges) as (keyof typeof ranges)[]) {
    if (field === "heartbeatInterval" && !settings.heartbeat) continue;
    if (
      (field === "retryInterval" || field === "maxAttempts") &&
      !settings.reconnect
    )
      continue;
    const [min, max] = ranges[field];
    const n = Number(settings[field]);
    if (!Number.isInteger(n) || n < min || n > max) {
      return { field, error: "outOfRange", min, max } as const;
    }
  }
  if (
    settings.heartbeat &&
    (!settings.heartbeatText.trim() ||
      textBytes(settings.heartbeatText) > MAX_MESSAGE_BYTES)
  ) {
    return { field: "heartbeatText", error: "badHeartbeat" } as const;
  }
  const options: ConnectionOptions = {
    url: endpoint.href,
    protocols,
    timeoutMs: Number(settings.timeout) * 1000,
    retry: {
      enabled: settings.reconnect,
      initialMs: Number(settings.retryInterval) * 1000,
      maxAttempts: Number(settings.maxAttempts),
    },
    heartbeat: {
      enabled: settings.heartbeat,
      text: settings.heartbeatText,
      intervalMs: Number(settings.heartbeatInterval) * 1000,
    },
  };
  return { options };
}
