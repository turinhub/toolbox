import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { createHistory } from "@/lib/websocket-tester/messages";
import {
  createSession,
  type ConnectionOptions,
  type SessionSnapshot,
} from "@/lib/websocket-tester/session";
import { displayUrl } from "@/lib/websocket-tester/validation";

export function useWebSocketTester() {
  const t = useTranslations("websocketTester");
  const [history] = useState(createHistory);
  const [log, setLog] = useState(history.snapshot);
  const [state, setState] = useState<SessionSnapshot>({
    status: "idle",
    attempt: 0,
  });
  const session = useRef<ReturnType<typeof createSession> | null>(null);

  // 翻译上下文刷新时保留连接，只在记录新事件时读取当前文案。
  const describeState = useEffectEvent((next: SessionSnapshot) =>
    [
      t(`status.${next.status}`),
      next.url && displayUrl(next.url),
      next.error && t(`errors.${next.error}`),
      next.closeCode && t("code", { code: String(next.closeCode) }),
      next.closeReason,
    ]
      .filter(Boolean)
      .join(" · ")
  );

  useEffect(() => {
    let pending: ReturnType<typeof setTimeout> | undefined;
    function refresh() {
      if (pending !== undefined) return;
      pending = setTimeout(() => {
        pending = undefined;
        setLog(history.snapshot());
      }, 100);
    }

    function startSession() {
      return createSession({
        onState(next) {
          setState(next);
          if (next.status === "connecting" && next.attempt) history.addRetry();
          history.append(next.error ? "error" : "system", describeState(next));
          refresh();
        },
        onMessage(kind, data) {
          history.append(kind, data);
          refresh();
        },
      });
    }
    session.current = startSession();
    function dispose() {
      session.current?.dispose();
      session.current = null;
      clearTimeout(pending);
      pending = undefined;
    }
    function onPageHide() {
      dispose();
      setState({ status: "closed", attempt: 0 });
    }
    function onPageShow() {
      if (!session.current) {
        session.current = startSession();
        setLog(history.snapshot());
      }
    }
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
      dispose();
    };
  }, [history]);

  return {
    state,
    ...log,
    connect: (options: ConnectionOptions) => session.current?.connect(options),
    disconnect: () => session.current?.disconnect(),
    send: (text: string) => session.current?.send(text) ?? false,
    clear: () => {
      history.clear();
      setLog(history.snapshot());
    },
  };
}
export type Tester = ReturnType<typeof useWebSocketTester>;
