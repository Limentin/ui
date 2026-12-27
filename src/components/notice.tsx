import { CircleAlertIcon, CircleCheckIcon, TriangleAlertIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

const ICONS = {
  critical: { Icon: CircleAlertIcon, color: "text-critical" },
  warning: { Icon: TriangleAlertIcon, color: "text-warning" },
  good: { Icon: CircleCheckIcon, color: "text-good" },
} as const;

interface NoticeProps {
  kind: keyof typeof ICONS;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}

/** Something to know. The icon says how bad it is, not only the colour. */
export function Notice({ kind, children, action, className }: NoticeProps) {
  const { Icon, color } = ICONS[kind];
  return (
    <div
      role={kind === "critical" ? "alert" : "status"}
      className={cn("flex flex-wrap items-center gap-3 rounded-lg border bg-card p-3", className)}
    >
      <Icon className={cn("size-5 shrink-0", color)} />
      <div className="min-w-0 flex-1 break-words whitespace-pre-wrap">{children}</div>
      {action}
    </div>
  );
}
