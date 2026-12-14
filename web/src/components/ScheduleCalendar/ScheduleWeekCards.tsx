import MemoView from "@/components/MemoView";
import i18n from "@/i18n";
import { dateKey, formatLongDate } from "@/lib/schedule-calendar";
import { cn } from "@/lib/utils";
import type { Memo } from "@/types/proto/api/v1/memo_service_pb";
import { useTranslate } from "@/utils/i18n";

interface Props {
  /** The seven days of the displayed week. */
  days: Date[];
  /** Memos grouped by local date key, as computed by groupScheduledMemos. */
  groups: Map<string, Memo[]>;
  /** When set, the matching day's card is highlighted. */
  selectedKey?: string | null;
}

/**
 * Week view item list: one card per day.
 *
 * Each card is headed by the weekday ("周一") and, when the day is not empty,
 * a short item count, with every memo planned for that day listed inside.
 * Today's card carries the primary border, matching the grid cell above.
 */
const ScheduleWeekCards = ({ days, groups, selectedKey }: Props) => {
  const t = useTranslate();
  const locale = i18n.language;
  const today = dateKey(new Date());

  return (
    <div className="grid gap-3">
      {days.map((day) => {
        const key = dateKey(day);
        const items = groups.get(key) ?? [];
        return (
          <section
            key={key}
            aria-label={formatLongDate(day, locale)}
            className={cn(
              "rounded-xl border bg-card p-3 sm:p-4",
              key === today && "border-primary",
              selectedKey === key && "ring-2 ring-primary ring-offset-1 ring-offset-card",
            )}
          >
            <h3 className="flex flex-wrap items-baseline gap-2 text-sm font-medium">
              <span>{day.toLocaleDateString(locale, { weekday: "short" })}</span>
              {items.length > 0 && (
                <span className="text-xs font-normal text-muted-foreground">
                  {items.length} {t("schedule.items")}
                </span>
              )}
            </h3>
            <div className="mt-2 space-y-2">
              {items.length === 0 ? (
                <p className="px-1 text-xs text-muted-foreground">{t("schedule.week-day-empty")}</p>
              ) : (
                items.map((memo) => <MemoView key={memo.name} memo={memo} showVisibility showPinned compact />)
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
};

export default ScheduleWeekCards;
