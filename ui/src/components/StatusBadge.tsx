import type { HTMLAttributes, ReactNode } from "react";
import {
  CheckCircle2,
  Circle,
  Clock3,
  Info,
  RefreshCw,
  TriangleAlert,
  Unplug,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import {
  statusBadgeVariant,
  statusClassNames,
  type StatusKind,
} from "@/design-system/tokens";
import { cn } from "@/shared/lib/utils";

const STATUS_ICON: Record<StatusKind, LucideIcon> = {
  success: CheckCircle2,
  warning: TriangleAlert,
  error: XCircle,
  info: Info,
  neutral: Circle,
  stale: RefreshCw,
  disconnected: Unplug,
  pending: Clock3,
};

export interface StatusBadgeProps extends Omit<BadgeProps, "variant"> {
  status: StatusKind;
  showIcon?: boolean;
  children: ReactNode;
}

export function StatusBadge({
  status,
  showIcon = false,
  className,
  children,
  ...props
}: StatusBadgeProps) {
  const Icon = STATUS_ICON[status];
  return (
    <Badge
      variant={statusBadgeVariant[status]}
      className={cn(showIcon && "gap-1.5", className)}
      {...props}
    >
      {showIcon ? (
        <Icon className={cn("size-3.5", statusClassNames[status].icon)} aria-hidden />
      ) : null}
      {children}
    </Badge>
  );
}

export function StatusDot({
  status,
  label,
  className,
  ...props
}: {
  status: StatusKind;
  label: string;
  className?: string;
} & HTMLAttributes<HTMLSpanElement>) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)} {...props}>
      <span className={cn("size-2 rounded-full", statusClassNames[status].dot)} aria-hidden />
      <span>{label}</span>
    </span>
  );
}
