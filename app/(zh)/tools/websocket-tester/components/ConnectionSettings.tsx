import { useTranslations } from "next-intl";
import { Activity, RotateCw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ranges, type Settings } from "@/lib/websocket-tester/validation";

export type FieldError = { field: keyof Settings; message: string };

export function ConnectionSettings({
  values,
  change,
  disabled,
  error,
}: {
  values: Settings;
  change: (update: Partial<Settings>) => void;
  disabled: boolean;
  error?: FieldError;
}) {
  const t = useTranslations("websocketTester");
  function field(key: keyof typeof ranges | "protocols" | "heartbeatText") {
    const range =
      key === "protocols" || key === "heartbeatText" ? undefined : ranges[key];
    const invalid = error?.field === key;
    return (
      <div className="min-w-0 space-y-2">
        <Label htmlFor={`ws-${key}`}>{t(key)}</Label>
        <Input
          type={range ? "number" : "text"}
          id={`ws-${key}`}
          name={key}
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          placeholder={key === "protocols" ? t("protocolsHint") : undefined}
          min={range?.[0]}
          max={range?.[1]}
          inputMode={range ? "numeric" : "text"}
          value={values[key]}
          onChange={e => change({ [key]: e.target.value })}
          aria-invalid={invalid}
          aria-describedby={invalid ? "ws-setting-error" : undefined}
          className="bg-background"
        />
        {invalid && (
          <p
            id="ws-setting-error"
            role="alert"
            className="text-sm text-destructive"
          >
            {error.message}
          </p>
        )}
      </div>
    );
  }
  return (
    <div
      id="ws-settings"
      className="grid gap-5 border-t pt-4 text-sm lg:grid-cols-3"
    >
      <div className="grid content-start gap-3">
        {field("protocols")}
        {field("timeout")}
      </div>
      {(["heartbeat", "reconnect"] as const).map(key => {
        const Icon = key === "heartbeat" ? Activity : RotateCw;
        return (
          <div key={key} className="min-w-0 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor={`ws-${key}`} className="flex items-center gap-2">
                <Icon className="size-4" aria-hidden="true" />
                {t(key)}
              </Label>
              <Switch
                id={`ws-${key}`}
                checked={values[key]}
                disabled={disabled}
                onCheckedChange={v => change({ [key]: v })}
              />
            </div>
            <p className="text-xs leading-5 text-muted-foreground">
              {t(key === "heartbeat" ? "heartbeatHint" : "retryHint")}
            </p>
            {values[key] &&
              (key === "heartbeat" ? (
                <>
                  {field("heartbeatText")}
                  {field("heartbeatInterval")}
                </>
              ) : (
                <>
                  {field("retryInterval")}
                  {field("maxAttempts")}
                </>
              ))}
          </div>
        );
      })}
    </div>
  );
}
