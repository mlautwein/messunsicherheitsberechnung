export const densityModes = ["comfortable", "compact"] as const;
export type DensityMode = (typeof densityModes)[number];

export const statusKinds = [
  "success",
  "warning",
  "error",
  "info",
  "neutral",
  "stale",
  "disconnected",
  "pending",
] as const;
export type StatusKind = (typeof statusKinds)[number];

export type BadgeTone =
  | "default"
  | "secondary"
  | "outline"
  | "info"
  | "warning"
  | "danger"
  | "success";

export const statusBadgeVariant = {
  success: "success",
  warning: "warning",
  error: "danger",
  info: "info",
  neutral: "secondary",
  stale: "warning",
  disconnected: "danger",
  pending: "warning",
} as const satisfies Record<StatusKind, BadgeTone>;

export const statusClassNames = {
  success: {
    dot: "bg-success",
    icon: "text-success",
    surface: "border-success/40 bg-success/10 text-foreground",
    subtleSurface: "border-success/30 bg-success/5",
    metricBorder: "border-l-success",
  },
  warning: {
    dot: "bg-warning",
    icon: "text-warning",
    surface: "border-warning/40 bg-warning/10 text-foreground",
    subtleSurface: "border-warning/30 bg-warning/5",
    metricBorder: "border-l-warning",
  },
  error: {
    dot: "bg-danger",
    icon: "text-danger",
    surface: "border-danger/40 bg-danger/10 text-foreground",
    subtleSurface: "border-danger/30 bg-danger/5",
    metricBorder: "border-l-danger",
  },
  info: {
    dot: "bg-info",
    icon: "text-info",
    surface: "border-info/40 bg-info/10 text-foreground",
    subtleSurface: "border-info/30 bg-info/5",
    metricBorder: "border-l-info",
  },
  neutral: {
    dot: "bg-muted-foreground",
    icon: "text-muted-foreground",
    surface: "border-border bg-muted/30 text-foreground",
    subtleSurface: "border-border bg-muted/20",
    metricBorder: "border-l-border",
  },
  stale: {
    dot: "bg-stale",
    icon: "text-stale",
    surface: "border-stale/40 bg-stale/10 text-foreground",
    subtleSurface: "border-stale/30 bg-stale/5",
    metricBorder: "border-l-stale",
  },
  disconnected: {
    dot: "bg-disconnected",
    icon: "text-disconnected",
    surface: "border-disconnected/40 bg-disconnected/10 text-foreground",
    subtleSurface: "border-disconnected/30 bg-disconnected/5",
    metricBorder: "border-l-disconnected",
  },
  pending: {
    dot: "bg-pending",
    icon: "text-pending",
    surface: "border-pending/40 bg-pending/10 text-foreground",
    subtleSurface: "border-pending/30 bg-pending/5",
    metricBorder: "border-l-pending",
  },
} as const satisfies Record<
  StatusKind,
  {
    dot: string;
    icon: string;
    surface: string;
    subtleSurface: string;
    metricBorder: string;
  }
>;

export function validationStatusKind(status: string | null | undefined): StatusKind {
  if (status === "Passed") return "success";
  if (status === "Failed") return "error";
  if (status === "Invalid") return "warning";
  return "neutral";
}

export function connectionStatusKind(status: string): StatusKind {
  if (status === "connected") return "success";
  if (status === "disconnected") return "disconnected";
  return "pending";
}

export const chartPalette = {
  primary: "hsl(var(--chart-primary))",
  secondary: "hsl(var(--chart-secondary))",
  tertiary: "hsl(var(--chart-tertiary))",
  muted: "hsl(var(--chart-muted))",
  precision: "hsl(var(--chart-precision))",
  bias: "hsl(var(--chart-bias))",
  additional: "hsl(var(--chart-additional))",
  validation: "hsl(var(--chart-validation))",
  success: "hsl(var(--success))",
  warning: "hsl(var(--warning))",
  error: "hsl(var(--danger))",
} as const;
