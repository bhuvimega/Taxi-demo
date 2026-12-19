import { Button } from "@/components/common/Button";

/** Loading placeholder: a few pulsing rows, so the page does not jump when data arrives. */
export function AdminLoading({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-14 animate-pulse rounded-xl bg-input/60" />
      ))}
    </div>
  );
}

/** Inline error with an optional retry. */
export function AdminError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="break-words">{message}</p>
      {onRetry && (
        <Button size="none" className="h-11 rounded-lg px-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
