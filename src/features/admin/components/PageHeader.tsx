import type { ReactNode } from "react";

type Props = {
  title: string;
  description?: string;
  /** Primary action(s), shown at the right on wide screens and below the title on phones. */
  actions?: ReactNode;
  back?: ReactNode;
};

/** The title block used at the top of every admin page. */
export function PageHeader({ title, description, actions, back }: Props) {
  return (
    <header className="space-y-2">
      {back}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="break-words text-xl font-bold tracking-tight sm:text-2xl">{title}</h1>
          {description && (
            <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>
          )}
        </div>
        {actions && <div className="flex shrink-0 gap-2 [&>*]:flex-1 sm:[&>*]:flex-none">{actions}</div>}
      </div>
    </header>
  );
}
