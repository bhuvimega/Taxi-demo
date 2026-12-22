import { Button } from "./Button";
import { Panel } from "./Panel";

// Shown when a request failed. The message is already safe (see shared/api/api-error.ts). Retry is optional.
export default function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Panel role="alert" className="p-6 text-center max-md:shadow-sm">
      <p className="text-sm">{message}</p>
      {onRetry && (
        <Button onClick={onRetry} className="mt-4 max-md:h-11">
          Try again
        </Button>
      )}
    </Panel>
  );
}
