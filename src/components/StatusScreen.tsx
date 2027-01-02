import type { ErrorCause } from "../data/errors.ts";
import { ErrorCauseText } from "./ErrorCauseText.tsx";

export function StatusScreen({
  message,
  cause,
  action,
  onAction,
  role = "status",
}: {
  message: string;
  /** Why it failed, when `message` reports a failure. */
  cause?: ErrorCause;
  action?: string;
  onAction?: () => void;
  role?: "status" | "alert";
}) {
  return (
    <div
      role={role}
      aria-busy={role === "status" ? true : undefined}
      className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f4f2f2] p-6 text-center text-sm text-[#1f1a1c]"
    >
      {role === "alert" ? (
        <span aria-hidden="true" className="status-error-icon">
          cloud_off
        </span>
      ) : (
        <span aria-hidden="true" className="status-spinner">
          <span />
        </span>
      )}
      <p>{message}</p>
      {cause && <ErrorCauseText cause={cause} />}
      {action && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="rounded-full bg-[#b50f35] px-5 py-2.5 font-medium text-white hover:bg-[#8e0f2e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b50f35]"
        >
          {action}
        </button>
      )}
    </div>
  );
}
