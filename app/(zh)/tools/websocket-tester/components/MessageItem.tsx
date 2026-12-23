import { memo, useState } from "react";
import { useTranslations } from "next-intl";
import {
  ArrowDownLeft,
  ArrowUpRight,
  HeartPulse,
  Info,
  CircleAlert,
  Copy,
  CornerUpLeft,
  Braces,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  type Entry,
  PREVIEW_LENGTH,
  formatBytes,
  formatJson,
  previewText,
} from "@/lib/websocket-tester/messages";

const icons = {
  sent: ArrowUpRight,
  received: ArrowDownLeft,
  system: Info,
  heartbeat: HeartPulse,
  error: CircleAlert,
};

export const MessageItem = memo(function MessageItem({
  entry,
  onUse,
  time,
}: {
  entry: Entry;
  onUse: (value: string) => void;
  time: string;
}) {
  const t = useTranslations("websocketTester");
  const [expanded, setExpanded] = useState(false);
  const [formatted, setFormatted] = useState("");
  const { kind, text, binary, truncated } = entry;
  const Icon = icons[kind];
  const event = kind === "system" || kind === "error";
  const content = formatted || text;
  const long = content.length > PREVIEW_LENGTH;
  const canUse = !event && !binary && !truncated;
  function toggleFormat() {
    if (formatted) {
      setFormatted("");
      return;
    }
    try {
      setFormatted(formatJson(text));
      setExpanded(true);
    } catch (e) {
      toast.error(t(e instanceof RangeError ? "complexJson" : "badJson"));
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t("copied"));
    } catch {
      toast.error(t("copyFailed"));
    }
  }
  return (
    <li className="min-w-0 space-y-1.5 py-3 text-sm">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded px-1.5 py-1 font-medium",
            {
              "bg-info-muted text-info-foreground": kind === "sent",
              "bg-success-muted text-success-foreground": kind === "received",
              "bg-muted": kind === "system" || kind === "heartbeat",
              "bg-destructive/10 text-destructive": kind === "error",
            }
          )}
        >
          <Icon aria-hidden="true" className="size-3.5" />
          {t(`kind.${kind}`)}
        </span>
        <time
          className="tabular-nums"
          dateTime={new Date(entry.at).toISOString()}
        >
          {time}
        </time>
        {!event && (
          <span className="tabular-nums">{formatBytes(entry.bytes)}</span>
        )}
        {canUse && (
          <div className="ml-auto flex items-center">
            {/^\s*[{[]/.test(text) && (
              <Button
                variant="ghost"
                size="icon"
                className="size-9"
                aria-label={t(formatted ? "original" : "format")}
                title={t(formatted ? "original" : "format")}
                aria-pressed={!!formatted}
                onClick={toggleFormat}
              >
                <Braces aria-hidden="true" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="size-9"
              aria-label={t("copy")}
              title={t("copy")}
              onClick={copy}
            >
              <Copy aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-9"
              aria-label={t("reuse")}
              title={t("reuse")}
              onClick={() => onUse(text)}
            >
              <CornerUpLeft aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>
      <pre
        className={cn(
          "max-h-80 overflow-auto whitespace-pre-wrap [overflow-wrap:anywhere]",
          event
            ? "font-sans text-xs leading-5 text-muted-foreground"
            : "font-mono text-sm leading-6"
        )}
      >
        {binary
          ? t("binary")
          : long && !expanded
            ? previewText(content) + "…"
            : content}
      </pre>
      {truncated && (
        <p className="text-xs text-muted-foreground">{t("truncated")}</p>
      )}
      {long && (
        <Button
          size="sm"
          variant="link"
          className="px-0"
          onClick={() => setExpanded(!expanded)}
        >
          {t(expanded ? "collapse" : "expand")}
        </Button>
      )}
    </li>
  );
});
