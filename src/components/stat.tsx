import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";

export function Stat({ label, value, about }: { label: string; value: string; about?: ReactNode }) {
  return (
    <Card className="px-4 py-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
      {about && <p className="mt-0.5 text-xs text-muted-foreground">{about}</p>}
    </Card>
  );
}
