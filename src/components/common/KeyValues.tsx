import { cell } from "@/shared/utils/format-value";
import { labelFromKey } from "@/shared/utils/format-text";
import { isObj } from "@/shared/utils/pick";

/** The lines of one object. A nested object or list of objects becomes an indented group of its own lines. */
function Lines({ data }: { data: Record<string, unknown> }) {
  const entries = Object.entries(data);
  if (entries.length === 0) return <p className="text-sm text-muted-foreground">-</p>;
  return (
    <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
      {entries.map(([k, v]) => {
        const nested = isObj(v) || (Array.isArray(v) && v.some(isObj));
        return (
          <div key={k} className={`min-w-0 ${nested ? "sm:col-span-2" : ""}`}>
            <dt className="text-muted-foreground">{labelFromKey(k)}</dt>
            <dd className="break-words font-medium">
              {isObj(v) ? (
                <div className="mt-1 rounded-xl bg-muted/50 p-3 font-normal">
                  <Lines data={v} />
                </div>
              ) : Array.isArray(v) && v.some(isObj) ? (
                <div className="mt-1 space-y-2 font-normal">
                  {v.map((item, i) => (
                    <div key={i} className="rounded-xl bg-muted/50 p-3">
                      {isObj(item) ? <Lines data={item} /> : cell(item)}
                    </div>
                  ))}
                </div>
              ) : (
                cell(v)
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

/** Shows one record as "Label: value" lines. Nested objects and lists are shown as more lines, never as JSON. */
export function KeyValues({ data }: { data: unknown }) {
  if (!isObj(data)) {
    return <p className="text-sm text-muted-foreground">{cell(data)}</p>;
  }
  return <Lines data={data} />;
}
export default KeyValues;
