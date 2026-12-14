import { create } from "@bufbuild/protobuf";
import { timestampFromDate } from "@bufbuild/protobuf/wkt";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ScheduleWeekCards from "@/components/ScheduleCalendar/ScheduleWeekCards";
import { addDays, dateKey, groupScheduledMemos } from "@/lib/schedule-calendar";
import { MemoSchema } from "@/types/proto/api/v1/memo_service_pb";

vi.mock("@/i18n", () => ({ default: { language: "en-US" } }));

vi.mock("@/utils/i18n", () => ({
  useTranslate: () => (key: string, values?: Record<string, unknown>) => {
    const dict: Record<string, string> = {
      "schedule.items": "items",
      "schedule.week-day-empty": "Nothing today",
    };
    let text = dict[key] ?? key;
    for (const [name, value] of Object.entries(values ?? {})) {
      text = text.replace(`{{${name}}}`, String(value));
    }
    return text;
  },
}));

// The memo card pulls in the editor, the user cache and the markdown renderer.
// The cards only need to know which memos they render.
vi.mock("@/components/MemoView", () => ({
  default: ({ memo }: { memo: { name: string; content: string } }) => <div data-testid="memo">{memo.content}</div>,
}));

const day = (value: string) => new Date(`${value}T00:00:00`);

const plannedMemo = (name: string, content: string, start: string, end: string) =>
  create(MemoSchema, {
    name,
    content,
    planStartTime: timestampFromDate(new Date(start)),
    planEndTime: timestampFromDate(new Date(end)),
  });

// The Monday-to-Sunday week of November 9–15, 2026.
const weekDays = Array.from({ length: 7 }, (_, index) => addDays(day("2026-11-09"), index));

const emptyGroups = groupScheduledMemos([], weekDays);

/** The card section that holds the given weekday heading. */
const cardOf = (weekday: string) => screen.getByText(weekday).closest("section") as HTMLElement;

describe("schedule week cards", () => {
  it("renders one card per day headed by the weekday and the count", () => {
    render(<ScheduleWeekCards days={weekDays} groups={emptyGroups} selectedKey={null} />);

    for (const weekday of ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]) {
      expect(screen.getByText(weekday)).toBeInTheDocument();
    }
    // Empty days hide the zero count and show the short hint.
    expect(cardOf("Mon")).not.toHaveTextContent("items");
    expect(screen.getAllByText("Nothing today")).toHaveLength(7);
  });

  it("lists each day's memos inside its own card", () => {
    const memos = [
      plannedMemo("memos/a", "monday task", "2026-11-09T09:00:00", "2026-11-09T10:00:00"),
      plannedMemo("memos/b", "wednesday task", "2026-11-11T09:00:00", "2026-11-11T10:00:00"),
    ];
    const groups = groupScheduledMemos(memos, weekDays);

    render(<ScheduleWeekCards days={weekDays} groups={groups} selectedKey={null} />);

    expect(cardOf("Mon")).toHaveTextContent("monday task");
    // A non-zero day shows the short count next to the weekday.
    expect(cardOf("Mon")).toHaveTextContent("1 items");
    expect(cardOf("Wed")).toHaveTextContent("wednesday task");
    expect(cardOf("Tue")).toHaveTextContent("Nothing today");
    expect(cardOf("Tue")).not.toHaveTextContent("monday task");
  });

  it("highlights the selected day only", () => {
    render(<ScheduleWeekCards days={weekDays} groups={emptyGroups} selectedKey={dateKey(weekDays[2])} />);

    expect(cardOf("Wed").className).toContain("ring-2");
    expect(cardOf("Mon").className).not.toContain("ring-2");
  });
});