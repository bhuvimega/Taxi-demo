type Props = {
  columns: string[];
  name: string; // plural, as it reads in "No customers yet"
};

/** A list page with no data source yet: the column headers and an empty state, no rows. */
export function EmptyTable({ columns, name }: Props) {
  return (
    <div className="xl:overflow-hidden xl:rounded-2xl xl:border xl:bg-card">
      {/* Desktops: the header row. Phones and tablets have no rows to show as cards. */}
      <div className="hidden xl:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="text-xs uppercase tracking-wide text-muted-foreground">
              {columns.map((c) => (
                <th key={c} scope="col" className="border-b bg-muted px-2 py-3 font-semibold">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
        </table>
      </div>
      <div className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground xl:border-0">
        <p className="font-semibold text-foreground">No {name} yet</p>
        <p className="mt-1">This will be connected when the backend is ready.</p>
      </div>
    </div>
  );
}
