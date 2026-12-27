import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useTranslations } from "use-intl";

import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";

interface QueryStateProps<T> {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
}

/** Shows that something loads or failed, and otherwise what came. */
export function QueryState<T>({ query, children }: QueryStateProps<T>) {
  const t = useTranslations("common");
  if (query.data !== undefined) return children(query.data);
  if (query.isPending) return <Loading />;
  const retry = (
    <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
      {t("retry")}
    </Button>
  );
  return (
    <Notice kind="critical" action={retry}>
      {query.error?.message}
    </Notice>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-muted-foreground">{children}</p>;
}
