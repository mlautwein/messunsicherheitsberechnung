import type { ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/StatusBadge";
import { statusClassNames } from "@/design-system/tokens";
import { cn } from "@/shared/lib/utils";

interface ErrorAlertProps {
  title?: ReactNode;
  message?: ReactNode;
  code?: string;
  action?: ReactNode;
  children?: ReactNode;
  onDismiss?: () => void;
  dismissLabel?: string;
  className?: string;
}

export function ErrorAlert({
  title,
  message,
  code,
  action,
  children,
  onDismiss,
  dismissLabel,
  className,
}: ErrorAlertProps) {
  return (
    <div
      role="alert"
      className={cn(
        "space-y-2 rounded-md border px-3 py-2 text-sm",
        statusClassNames.error.surface,
        className,
      )}
    >
      <div className="flex items-start gap-2">
        <StatusBadge status="error" showIcon>
          {title ?? "Fehler"}
        </StatusBadge>
        {message ? <p className="min-w-0 flex-1 pt-0.5">{message}</p> : <div className="min-w-0 flex-1" />}
        {onDismiss ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="-mr-2 -mt-1 size-7"
            aria-label={dismissLabel}
            title={dismissLabel}
            onClick={onDismiss}
          >
            <X aria-hidden />
          </Button>
        ) : null}
      </div>
      {code ? <code className="block pl-0.5 text-xs text-muted-foreground">{code}</code> : null}
      {children ? <div className="text-xs text-muted-foreground">{children}</div> : null}
      {action ? <div>{action}</div> : null}
    </div>
  );
}
