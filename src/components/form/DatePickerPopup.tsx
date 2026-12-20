"use client";

import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "@/components/icons";
import { ThemedSelect } from "./ThemedSelect";
import { MONTH_NAMES, formatTime, pad2, toLocalISO } from "@/shared/utils/format-date";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

type Parts = { date: string; hh: number; mm: number };

/** "2026-10-20T18:35", "2026-10-20" or "18:35" (no date) -> its parts (no time zones involved), or null. */
function parse(value: string): Parts | null {
  const t = /^(\d{2}):(\d{2})$/.exec(value);
  if (t) return { date: "", hh: Number(t[1]), mm: Number(t[2]) };
  const m = /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}):(\d{2}))?/.exec(value);
  return m ? { date: m[1], hh: Number(m[2] ?? 0), mm: Number(m[3] ?? 0) } : null;
}

/** The picked value as text for the button: "20 Oct 2026, 6:35 PM" or "20 Oct 2026". */
export function formatPicked(value: string, withTime: boolean) {
  const p = parse(value);
  if (!p) return "";
  if (!p.date) return formatTime(`${pad2(p.hh)}:${pad2(p.mm)}`);
  const [y, m, d] = p.date.split("-").map(Number);
  const day = `${d} ${MONTH_NAMES[m - 1].slice(0, 3)} ${y}`;
  return withTime ? `${day}, ${formatTime(`${pad2(p.hh)}:${pad2(p.mm)}`)}` : day;
}

/** A calendar day (local time) as "2026-10-20". */
const iso = (d: Date) => toLocalISO(d, false);
const toDate = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};

type Props = {
  mode: "date" | "datetime" | "time";
  value: string;
  /** Earliest value, same format as the value. */
  min?: string;
  disablePast?: boolean;
  /** Clear is hidden for a required field. */
  required?: boolean;
  onChange: (value: string) => void;
  onClose: () => void;
};

/** The themed calendar (and hour / minute selects, or only those for mode="time") shown inside the popover. Keys: arrows, PageUp/PageDown, Enter, Esc. */
export function DatePickerPopup({ mode, value, min, disablePast, required, onChange, onClose }: Props) {
  const withTime = mode !== "date";
  const [now] = useState(() => new Date());
  const nowMinute = Math.floor(now.getMinutes() / 5) * 5; // a new value starts at the current time, on a 5-minute step
  const today = iso(now);
  const earliest = mode === "time" ? "" : min || (disablePast ? toLocalISO(now, withTime) : "");
  const minDay = earliest.slice(0, 10);

  const picked = parse(value);
  const start = toDate(picked?.date || today);
  const [view, setView] = useState({ y: start.getFullYear(), m: start.getMonth() });
  const [focusDay, setFocusDay] = useState(picked?.date || today);
  const moved = useRef(true); // focus the day button after the first render and after each key move
  const grid = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    grid.current?.querySelector<HTMLButtonElement>(`[data-date="${focusDay}"]`)?.focus();
  }, [focusDay, view]);

  const isDisabled = (d: string) => minDay !== "" && d < minDay;

  /** Writes the value. Under the earliest value it becomes the earliest value. */
  const commit = (date: string, hh: number, mm: number) => {
    let next = mode === "time" ? `${pad2(hh)}:${pad2(mm)}` : withTime ? `${date}T${pad2(hh)}:${pad2(mm)}` : date;
    const floor = withTime && earliest.length === 10 ? `${earliest}T00:00` : earliest;
    if (floor && next < floor) next = floor;
    onChange(next);
  };

  const pick = (date: string) => {
    if (isDisabled(date)) return;
    commit(date, picked?.hh ?? now.getHours(), picked?.mm ?? nowMinute);
    if (!withTime) onClose();
  };

  const goTo = (date: Date) => {
    moved.current = true;
    setFocusDay(iso(date));
    setView({ y: date.getFullYear(), m: date.getMonth() });
  };

  const shiftMonth = (by: number) => setView((v) => {
    const d = new Date(v.y, v.m + by, 1);
    return { y: d.getFullYear(), m: d.getMonth() };
  });

  const onGridKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const from = toDate(focusDay);
    const step: Record<string, () => Date> = {
      ArrowLeft: () => new Date(from.getFullYear(), from.getMonth(), from.getDate() - 1),
      ArrowRight: () => new Date(from.getFullYear(), from.getMonth(), from.getDate() + 1),
      ArrowUp: () => new Date(from.getFullYear(), from.getMonth(), from.getDate() - 7),
      ArrowDown: () => new Date(from.getFullYear(), from.getMonth(), from.getDate() + 7),
      Home: () => new Date(from.getFullYear(), from.getMonth(), from.getDate() - from.getDay()),
      End: () => new Date(from.getFullYear(), from.getMonth(), from.getDate() + (6 - from.getDay())),
      PageUp: () => new Date(from.getFullYear(), from.getMonth() - 1, from.getDate()),
      PageDown: () => new Date(from.getFullYear(), from.getMonth() + 1, from.getDate()),
    };
    const next = step[e.key];
    if (!next) return;
    e.preventDefault();
    goTo(next());
  };

  const firstOfMonth = new Date(view.y, view.m, 1);
  const cells = Array.from({ length: 42 }, (_, i) => new Date(view.y, view.m, 1 - firstOfMonth.getDay() + i));

  const hh = picked?.hh ?? now.getHours();
  const mm = picked?.mm ?? nowMinute;
  const minutes = Array.from({ length: 12 }, (_, i) => i * 5);
  if (!minutes.includes(mm)) minutes.push(mm);
  minutes.sort((a, b) => a - b);

  const small = "h-10 rounded-lg px-4 text-sm font-semibold transition-colors focus-ring";

  const onEscape = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Escape") return;
    e.stopPropagation(); // closes the picker only, not a dialog behind it
    onClose();
  };

  // Time only: the two lists and the buttons, no calendar.
  if (mode === "time") {
    return (
      <div className="space-y-3" onKeyDown={onEscape}>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ["Hour", pad2(hh), Array.from({ length: 24 }, (_, h) => pad2(h)), (v: number) => commit("", v, mm)],
              ["Minute", pad2(mm), minutes.map(pad2), (v: number) => commit("", hh, v)],
            ] as const
          ).map(([label, current, values, set]) => (
            <div key={label} className="field-control" data-select="">
              <ThemedSelect
                value={current}
                onValueChange={(v) => set(Number(v))}
                options={values.map((v) => ({ value: v, label: v }))}
                aria-label={label}
                listLabel={label}
                className="flex border-input pl-3"
              />
              <Icon icon={ChevronDown} className="field-icon field-icon-end" />
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          {!required && (
            <button
              type="button"
              className={`${small} bg-muted text-foreground hover:bg-muted/70`}
              onClick={() => {
                onChange("");
                onClose();
              }}
            >
              Clear
            </button>
          )}
          <button
            type="button"
            className={`${small} ml-auto bg-brand-dark text-white hover:bg-brand-hover`}
            onClick={() => {
              if (!picked) commit("", hh, mm); // the lists show a time: keep it
              onClose();
            }}
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="space-y-3"
      onKeyDown={onEscape}
    >
      <div className="flex items-center justify-between gap-2">
        <button type="button" className="icon-btn bg-muted" onClick={() => shiftMonth(-1)} aria-label="Previous month">
          <ChevronLeft className="size-5" aria-hidden="true" />
        </button>
        <p className="text-sm font-semibold" aria-live="polite">
          {MONTH_NAMES[view.m]} {view.y}
        </p>
        <button type="button" className="icon-btn bg-muted" onClick={() => shiftMonth(1)} aria-label="Next month">
          <ChevronRight className="size-5" aria-hidden="true" />
        </button>
      </div>

      <div ref={grid} role="group" aria-label={`${MONTH_NAMES[view.m]} ${view.y}`} onKeyDown={onGridKey}>
        <div className="grid grid-cols-7 pb-1 text-center text-xs font-semibold text-muted-foreground" aria-hidden="true">
          {WEEKDAYS.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-y-1">
          {cells.map((d) => {
            const date = iso(d);
            const selected = date === picked?.date;
            const off = isDisabled(date);
            const outside = d.getMonth() !== view.m;
            return (
              <button
                key={date}
                type="button"
                data-date={date}
                tabIndex={date === focusDay ? 0 : -1}
                aria-pressed={selected}
                aria-disabled={off || undefined}
                aria-current={date === today ? "date" : undefined}
                aria-label={`${d.getDate()} ${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}${off ? ", unavailable" : ""}`}
                onClick={() => {
                  setFocusDay(date);
                  pick(date);
                }}
                className={`focus-ring flex h-10 items-center justify-center rounded-lg text-sm transition-colors ${
                  selected
                    ? "bg-brand-dark font-semibold text-white"
                    : off
                      ? "cursor-not-allowed text-subtle opacity-50"
                      : outside
                        ? "text-subtle hover:bg-brand-light"
                        : "text-foreground hover:bg-brand-light"
                } ${date === today && !selected ? "ring-2 ring-brand" : ""}`}
              >
                {d.getDate()}
              </button>
            );
          })}
        </div>
      </div>

      {withTime && (
        <div className="grid grid-cols-2 gap-2">
          <div className="field-control" data-select="">
            <select
              aria-label="Hour"
              value={hh}
              onChange={(e) => commit(picked?.date || today, Number(e.target.value), mm)}
            >
              {Array.from({ length: 24 }, (_, h) => (
                <option key={h} value={h}>{pad2(h)}</option>
              ))}
            </select>
            <Icon icon={ChevronDown} className="field-icon field-icon-end" />
          </div>
          <div className="field-control" data-select="">
            <select
              aria-label="Minute"
              value={mm}
              onChange={(e) => commit(picked?.date || today, hh, Number(e.target.value))}
            >
              {minutes.map((m) => (
                <option key={m} value={m}>{pad2(m)}</option>
              ))}
            </select>
            <Icon icon={ChevronDown} className="field-icon field-icon-end" />
          </div>
        </div>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          className={`${small} bg-brand-light text-brand-text hover:bg-brand-light/70`}
          onClick={() => {
            goTo(toDate(today));
            pick(today);
          }}
        >
          Today
        </button>
        {!required && (
          <button
            type="button"
            className={`${small} bg-muted text-foreground hover:bg-muted/70`}
            onClick={() => {
              onChange("");
              onClose();
            }}
          >
            Clear
          </button>
        )}
        {withTime && (
          <button type="button" className={`${small} ml-auto bg-brand-dark text-white hover:bg-brand-hover`} onClick={onClose}>
            Done
          </button>
        )}
      </div>
    </div>
  );
}
