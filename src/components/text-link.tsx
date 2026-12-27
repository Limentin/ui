import type { ReactNode } from "react";
import { Link } from "react-router";

import { Button } from "@/components/ui/button";

export function TextLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Button asChild variant="link" size="inline">
      <Link to={to}>{children}</Link>
    </Button>
  );
}
