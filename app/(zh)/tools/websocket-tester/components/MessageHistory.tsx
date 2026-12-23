import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowDownToLine,
  List,
  MessagesSquare,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { MESSAGE_KINDS, PAGE_SIZE } from "@/lib/websocket-tester/messages";
import type { Tester } from "../hooks/useWebSocketTester";
import { MessageItem } from "./MessageItem";

export function MessageHistory({
  entries,
  clear,
  onUse,
  dropped,
}: Pick<Tester, "entries" | "clear"> & {
  onUse: (text: string) => void;
  dropped: number;
}) {
  const t = useTranslations("websocketTester");
  const locale = useLocale();
  const clock = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        hourCycle: "h23",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        fractionalSecondDigits: 3,
      }),
    [locale]
  );
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [pausedAt, setPausedAt] = useState<number | null>(null);
  const follow = pausedAt === null;
  function setFollow(enabled: boolean) {
    setPausedAt(current =>
      enabled ? null : (current ?? entries.at(-1)?.id ?? 0)
    );
  }
  const [limit, setLimit] = useState(PAGE_SIZE);
  const list = useRef<HTMLDivElement>(null);
  const search = useDeferredValue(query.trim().toLowerCase());
  const matches = useMemo(
    () =>
      entries.filter(
        entry =>
          (filter === "all" || entry.kind === filter) &&
          (!search || entry.text.toLowerCase().includes(search))
      ),
    [entries, filter, search]
  );
  const latestId = matches.at(-1)?.id;
  function bottom() {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }
  useEffect(() => {
    if (follow) bottom();
  }, [latestId, follow, filter, search]);
  // 暂停时固定窗口末尾，防止滚动位置不变但旧消息被新消息顶走。
  const end =
    pausedAt === null
      ? matches.length
      : matches.findLastIndex(item => item.id <= pausedAt) + 1;
  const visible = matches.slice(Math.max(0, end - limit), end);
  const pending = matches.length - end;
  return (
    <Card className="flex min-w-0 flex-col gap-3 p-4 shadow-sm sm:p-5">
      <section
        aria-label={t("history")}
        className="flex min-w-0 flex-1 flex-col gap-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="inline-flex items-center gap-2 font-semibold">
            <List className="size-4 text-muted-foreground" aria-hidden="true" />
            {t("history")}
            <span className="rounded-md bg-muted px-2 py-0.5 text-xs tabular-nums text-muted-foreground">
              {matches.length}
            </span>
          </h2>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                disabled={!entries.length}
                className="h-9 text-muted-foreground"
              >
                <Trash2 aria-hidden="true" />
                {t("clearLog")}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("clearTitle")}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t("clearInfo")}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={() => {
                    clear();
                    setFollow(true);
                    setLimit(PAGE_SIZE);
                    setQuery("");
                    setFilter("all");
                    toast.success(t("clearedLog"));
                  }}
                >
                  {t("confirmClear")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select
            value={filter}
            onValueChange={value => {
              setFilter(value);
              setLimit(PAGE_SIZE);
            }}
          >
            <SelectTrigger aria-label={t("filter")} className="w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("all")}</SelectItem>
              {MESSAGE_KINDS.map(kind => (
                <SelectItem key={kind} value={kind}>
                  {t(`kind.${kind}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="relative min-w-28 flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground"
            />
            <Input
              name="search"
              aria-label={t("search")}
              placeholder={t("search")}
              type="search"
              autoComplete="off"
              spellCheck={false}
              className="pl-9"
              value={query}
              onChange={e => {
                setQuery(e.target.value);
                setLimit(PAGE_SIZE);
              }}
            />
          </div>
        </div>
        {dropped > 0 && (
          <p className="text-xs text-muted-foreground">
            {t("dropped", { count: dropped })}
          </p>
        )}
        <div
          ref={list}
          className="h-72 min-w-0 flex-1 overflow-auto overscroll-contain border-y pr-1 [flex-basis:18rem]"
        >
          {end === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
              <MessagesSquare className="mb-1 size-7" aria-hidden="true" />
              <p className="font-medium text-foreground">
                {pending
                  ? t("pending", { count: pending })
                  : entries.length
                    ? t("noResults")
                    : t("empty")}
              </p>
              {!entries.length && (
                <p className="max-w-xs text-xs leading-5">{t("emptyHint")}</p>
              )}
            </div>
          ) : (
            <>
              {end > limit && (
                <Button
                  variant="link"
                  className="w-full"
                  onClick={() => {
                    setFollow(false);
                    setLimit(limit + PAGE_SIZE);
                  }}
                >
                  {t("older")}
                </Button>
              )}
              <ul className="divide-y">
                {visible.map(entry => (
                  <MessageItem
                    key={entry.id}
                    entry={entry}
                    time={clock.format(entry.at)}
                    onUse={onUse}
                  />
                ))}
              </ul>
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Switch
              id="ws-follow"
              checked={follow}
              onCheckedChange={setFollow}
            />
            <Label htmlFor="ws-follow">{t("autoScroll")}</Label>
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={!matches.length}
            className="h-9 text-muted-foreground"
            onClick={() => {
              setFollow(true);
              bottom();
            }}
          >
            <ArrowDownToLine aria-hidden="true" />
            {t("latest")}
            {pending > 0 && <span className="tabular-nums">+{pending}</span>}
          </Button>
        </div>
      </section>
    </Card>
  );
}
