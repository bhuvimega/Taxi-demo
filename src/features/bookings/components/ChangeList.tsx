import { formatWhen } from "@/shared/utils/format-date";
import type { Change } from "../utils/reschedule";

/** A booking's changes, read only. `showBy` = say who made each one (admin). */
export function ChangeList({ changes, showBy }: { changes: Change[]; showBy?: boolean }) {
  return (
    <ul className="divide-y">
      {changes.map((c, i) => (
        <li key={i} className="space-y-0.5 py-3 text-sm break-words [overflow-wrap:anywhere]">
          <p className="font-semibold">{c.title}</p>
          <p className="text-muted-foreground">
            {formatWhen(c.at)}
            {showBy && c.by ? ` · ${c.by}` : ""}
          </p>
          {c.about && <p>{c.about}</p>}
          {c.lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
          {c.reason && <p>Reason: {c.reason}</p>}
        </li>
      ))}
    </ul>
  );
}
