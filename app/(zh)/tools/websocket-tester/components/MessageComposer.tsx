import {
  type Ref,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  useDeferredValue,
} from "react";
import { useTranslations } from "next-intl";
import { Braces, Send, Eraser, SquarePen, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  formatBytes,
  formatJson,
  MAX_MESSAGE_BYTES,
  textBytes,
} from "@/lib/websocket-tester/messages";
import type { Tester } from "../hooks/useWebSocketTester";

export type EditorHandle = { fill: (text: string) => void };

export function MessageComposer({
  ref,
  enabled,
  send,
}: {
  ref: Ref<EditorHandle>;
  enabled: boolean;
  send: Tester["send"];
}) {
  const t = useTranslations("websocketTester");
  const [text, setText] = useState("");
  const [previousDraft, setPreviousDraft] = useState<string | null>(null);
  const [mode, setMode] = useState("text");
  const [error, setError] = useState("");
  const editor = useRef<HTMLTextAreaElement>(null);
  const deferred = useDeferredValue(text);
  const bytes = useMemo(() => textBytes(deferred), [deferred]);
  function update(value: string, allowUndo = false) {
    setPreviousDraft(allowUndo && text && text !== value ? text : null);
    setText(value);
    setError("");
  }
  useImperativeHandle(ref, () => ({
    fill(next) {
      update(next, true);
      editor.current?.focus();
      toast.success(t("filled"));
    },
  }));

  function handle(format: boolean) {
    if (!text || (!enabled && !format)) return;
    if (textBytes(text) > MAX_MESSAGE_BYTES) {
      setError(t("tooLarge"));
      return;
    }
    if (format || mode === "json") {
      try {
        if (format) {
          update(formatJson(text), true);
          toast.success(t("formatted"));
          return;
        }
        JSON.parse(text);
      } catch (e) {
        setError(t(e instanceof RangeError ? "complexJson" : "badJson"));
        editor.current?.focus();
        return;
      }
    }
    const sent = send(text);
    setError(sent === "busy" ? t("busy") : sent ? "" : t("errors.send"));
  }

  return (
    <Card className="flex min-w-0 flex-col p-4 shadow-sm sm:p-5">
      <Tabs
        className="flex flex-1 flex-col gap-4"
        value={mode}
        onValueChange={value => {
          setMode(value);
          setError("");
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-semibold">
            <SquarePen
              aria-hidden="true"
              className="size-4 text-muted-foreground"
            />
            {t("compose")}
          </h2>
          <TabsList aria-label={t("mode")}>
            <TabsTrigger value="text">{t("textMode")}</TabsTrigger>
            <TabsTrigger value="json">JSON</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value={mode} className="mt-0 flex flex-1 flex-col gap-2">
          <Label className="sr-only" htmlFor="ws-body">
            {t("body")}
          </Label>
          <Textarea
            ref={editor}
            id="ws-body"
            name="message"
            value={text}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={mode === "json" ? '{"type":"hello"}' : t("editorHint")}
            className="min-h-48 flex-1 resize-y bg-muted/20 p-3 font-mono text-sm leading-6 lg:min-h-64"
            aria-invalid={!!error}
            aria-describedby={error ? "ws-compose-error" : "ws-send-tip"}
            onChange={event => update(event.target.value)}
            onKeyDown={event => {
              if (
                event.key === "Enter" &&
                (event.metaKey || event.ctrlKey) &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                if (!event.repeat) handle(false);
              }
            }}
          />
          {error && (
            <p
              role="alert"
              id="ws-compose-error"
              className="text-sm text-destructive"
            >
              {error}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums text-muted-foreground">
            <span>{formatBytes(bytes)} / 1 MiB</span>
            <span id="ws-send-tip">
              {enabled ? t("shortcut") : t("waiting")}
            </span>
          </div>
        </TabsContent>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-10"
            disabled={!text}
            onClick={() => handle(true)}
          >
            <Braces aria-hidden="true" />
            {t("format")}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-10"
            aria-label={t("clear")}
            title={t("clear")}
            disabled={!text}
            onClick={() => {
              update("", true);
              toast.success(t("cleared"));
            }}
          >
            <Eraser aria-hidden="true" />
          </Button>
          {previousDraft !== null && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-10"
              aria-label={t("undo")}
              title={t("undo")}
              onClick={() => {
                update(previousDraft);
                editor.current?.focus();
              }}
            >
              <Undo2 aria-hidden="true" />
            </Button>
          )}
          <Button
            type="button"
            className="ml-auto h-10"
            disabled={!enabled || !text}
            onClick={() => handle(false)}
          >
            <Send aria-hidden="true" />
            {t("compose")}
          </Button>
        </div>
      </Tabs>
    </Card>
  );
}
