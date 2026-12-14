import { create } from "@bufbuild/protobuf";
import { timestampFromDate } from "@bufbuild/protobuf/wkt";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SchedulePeriodList from "@/components/ScheduleCalendar/SchedulePeriodList";
import { addDays, dateKey } from "@/lib/schedule-calendar";
import { MemoSchema } from "@/types/proto/api/v1/memo_service_pb";

vi.mock("@/i18n", () => ({ default: { language: "en-US" } }));

vi.mock("@/utils/i18n", () => ({
  useTranslate: () => (key: string, values?: Record<string, unknown>) => {
    const dict: Record<string, string> = {
      "schedule.count": "{{count}} items",
      "schedule.day-empty": "Nothing planned for this day.",
      "schedule.period-empty": "Nothing planned for this period.",
      "schedule.week-heading": "Week {{index}} of {{month}}",
    };
    let text = dict[key] ?? key;
    for (const [name, value] of Object.entries(values ?? {})) {
      text = text.replace(`{{${name}}}`, String(value));
    }
    return text;
  },
}));

// The memo card pulls in the editor, the user cache and the markdown renderer.
// The list only needs to know which memos it renders and in which order.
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

// Four full weeks of November 2026 (Nov 1 is a Sunday).
const monthDays = Array.from({ length: 28 }, (_, index) => addDays(day("2026-11-01"), index));

describe("schedule period list", () => {
  it("groups the month view by week", () => {
    const memos = [plannedMemo("memos/a", "first week task", "2026-11-02T09:00:00", "2026-11-02T10:00:00")];

    render(<SchedulePeriodList memos={memos} days={monthDays} anchorMonth={10} selectedDayKey={null} />);

    expect(screen.getByText(/Week 1 of November/)).toBeInTheDocument();
    expect(screen.getByText("first week task")).toBeInTheDocument();
  });

  it("shows only the selected day", () => {
    const memos = [
      plannedMemo("memos/a", "november 2 task", "2026-11-02T09:00:00", "2026-11-02T10:00:00"),
      plannedMemo("memos/b", "november 4 task", "2026-11-04T09:00:00", "2026-11-04T10:00:00"),
    ];

    render(<SchedulePeriodList memos={memos} days={monthDays} anchorMonth={10} selectedDayKey={dateKey(day("2026-11-04"))} />);

    expect(screen.getByText("november 4 task")).toBeInTheDocument();
    expect(screen.queryByText("november 2 task")).not.toBeInTheDocument();
  });

  it("reports an empty period", () => {
    render(<SchedulePeriodList memos={[]} days={monthDays} anchorMonth={10} selectedDayKey={null} />);

    expect(screen.getByText("Nothing planned for this period.")).toBeInTheDocument();
  });
});