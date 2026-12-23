import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  Cable,
  LoaderCircle,
  Plug,
  Unplug,
  SlidersHorizontal,
  ArrowUp,
  ArrowDown,
  Clock3,
  Timer,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  defaultSettings,
  displayUrl,
  validateSettings,
} from "@/lib/websocket-tester/validation";
import { formatBytes } from "@/lib/websocket-tester/messages";
import type { Tester } from "../hooks/useWebSocketTester";
import { ConnectionSettings, type FieldError } from "./ConnectionSettings";

function ConnectionTime({ state }: { state: Tester["state"] }) {
  const t = useTranslations("websocketTester");
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (state.status !== "open" && state.status !== "retrying") return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [state.status]);
  if (state.status === "retrying" && state.retryAt)
    return (
      <span>
        {t("retryCountdown", {
          seconds: Math.max(0, Math.ceil((state.retryAt - now) / 1000)),
          attempt: state.attempt,
        })}
      </span>
    );
  const seconds =
    state.openedAt === undefined
      ? 0
      : Math.max(0, Math.floor((now - state.openedAt) / 1000));
  const time = [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map(n => String(n).padStart(2, "0"))
    .join(":");
  return (
    <span className="inline-flex items-center gap-1.5">
      <Clock3 aria-hidden="true" className="size-3.5" />
      {t("duration")} {time}
    </span>
  );
}

export function ConnectionPanel({
  state: session,
  stats,
  connect,
  disconnect,
}: Pick<Tester, "state" | "stats" | "connect" | "disconnect">) {
  const t = useTranslations("websocketTester");
  const [values, setValues] = useState(defaultSettings);
  const [target, setTarget] = useState<"draft" | "configured" | "submitted">(
    "draft"
  );
  const state: Tester["state"] =
    target === "submitted" ? session : { status: "idle", attempt: 0 };
  const [error, setError] = useState<FieldError>();
  const [advanced, setAdvanced] = useState(false);
  const { status } = state;
  const active =
    status === "connecting" ||
    status === "open" ||
    status === "closing" ||
    status === "retrying";
  const invalid = error?.field === "url";
  const label =
    status === "open"
      ? "disconnect"
      : status === "retrying"
        ? "stopRetry"
        : status === "connecting"
          ? "cancelConnect"
          : status === "closing"
            ? "status.closing"
            : "connect";
  const Icon =
    status === "connecting" || status === "closing"
      ? LoaderCircle
      : active
        ? Unplug
        : Plug;

  // 空地址时可以预设参数。地址填好或设置已绑定后，换址不得向新服务发送旧心跳和子协议。
  function bindSettings() {
    if (target === "draft" && values.url.trim()) setTarget("configured");
  }

  function changeAddress(url: string) {
    if (target !== "draft" && url !== values.url) {
      setTarget("draft");
      if (values.heartbeat || values.protocols || values.reconnect) {
        toast.info(t("resetSettings"));
      }
      setValues({ ...defaultSettings, url });
    } else {
      setValues({ ...values, url });
    }
    setError(undefined);
  }

  function toggleConnection() {
    if (active) {
      disconnect();
      return;
    }
    const result = validateSettings(
      values,
      window.location.protocol === "https:"
    );
    if ("error" in result && result.error) {
      bindSettings();
      const message =
        result.error === "outOfRange"
          ? t("outOfRange", { min: result.min, max: result.max })
          : t(result.error);
      setError({ field: result.field, message });
      if (result.field !== "url") setAdvanced(true);
      requestAnimationFrame(() =>
        document.getElementById(`ws-${result.field}`)?.focus()
      );
      return;
    }
    setError(undefined);
    if (result.options) {
      setTarget("submitted");
      connect(result.options);
    }
  }

  return (
    <Card className="min-w-0 p-4 shadow-sm sm:p-5">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label
            htmlFor="ws-url"
            className="inline-flex items-center gap-2 font-semibold"
          >
            <Cable aria-hidden="true" className="size-4" />
            {t("server")}
          </Label>
          <span
            role="status"
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium",
              status === "open"
                ? "bg-success-muted text-success-foreground"
                : status === "failed"
                  ? "bg-destructive/10 text-destructive"
                  : active
                    ? "bg-info-muted text-info-foreground"
                    : "bg-muted text-muted-foreground"
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "size-2 rounded-full",
                status === "open" ? "bg-success" : "bg-current"
              )}
            />
            {t(`status.${status}`)}
          </span>
        </div>
        <div className="flex flex-wrap gap-2 sm:flex-nowrap">
          <Input
            id="ws-url"
            name="url"
            type="url"
            inputMode="url"
            className="h-11 min-w-0 basis-full font-mono text-sm sm:flex-1"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="wss://example.com/ws"
            readOnly={active}
            aria-invalid={invalid}
            aria-describedby={invalid ? "ws-url-error" : "ws-hint"}
            value={active && state.url ? displayUrl(state.url) : values.url}
            onChange={e => changeAddress(e.target.value)}
            onBlur={bindSettings}
            onKeyDown={e => {
              if (
                e.key === "Enter" &&
                !e.repeat &&
                !e.nativeEvent.isComposing &&
                !active
              ) {
                e.preventDefault();
                toggleConnection();
              }
            }}
          />
          <Button
            type="button"
            variant="outline"
            className="h-11 flex-1 sm:flex-none"
            aria-expanded={advanced}
            aria-controls={advanced ? "ws-settings" : undefined}
            onClick={() => setAdvanced(!advanced)}
          >
            <SlidersHorizontal aria-hidden="true" />
            {t("settings")}
          </Button>
          <Button
            className="h-11 min-w-24 flex-1 sm:flex-none"
            variant={active ? "secondary" : "default"}
            type="button"
            onClick={toggleConnection}
            disabled={status === "closing"}
          >
            <Icon
              aria-hidden="true"
              className={
                Icon === LoaderCircle ? "motion-safe:animate-spin" : ""
              }
            />
            {t(label)}
          </Button>
        </div>
        {invalid && (
          <p
            role="alert"
            id="ws-url-error"
            className="text-sm text-destructive"
          >
            {error.message}
          </p>
        )}
        <p id="ws-hint" className="text-xs leading-5 text-muted-foreground">
          {active ? t("locked") : t("privacy")}
        </p>
        {advanced && (
          <ConnectionSettings
            values={values}
            change={update => {
              bindSettings();
              setValues({ ...values, ...update });
              setError(undefined);
            }}
            disabled={active}
            error={error}
          />
        )}
      </div>
      {state.error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {t(`errors.${state.error}`)}
        </p>
      )}
      {state.closeCode !== undefined && (
        <p className="mt-2 break-words text-xs text-muted-foreground">
          {t("code", { code: String(state.closeCode) })} {state.closeReason}
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t pt-3 text-xs tabular-nums text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Timer aria-hidden="true" className="size-3.5" />
          {t("latency")}{" "}
          {state.handshakeMs === undefined ? "—" : `${state.handshakeMs} ms`}
        </span>
        <ConnectionTime state={state} />
        <span className="inline-flex items-center gap-1">
          <ArrowUp aria-hidden="true" className="size-3.5" />
          {t("kind.sent")} {stats.sent}
        </span>
        <span className="inline-flex items-center gap-1">
          <ArrowDown aria-hidden="true" className="size-3.5" />
          {t("kind.received")} {stats.received}
        </span>
        <span>
          {t("traffic")} {formatBytes(stats.bytes)}
        </span>
        <span>
          {t("retries")} {stats.retries}
        </span>
        {state.protocol && (
          <span className="break-all">
            {t("protocol")} {state.protocol}
          </span>
        )}
      </div>
    </Card>
  );
}
