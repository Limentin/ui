import { PlusIcon } from "lucide-react";
import { Link } from "react-router";
import { useTranslations } from "use-intl";

import { Block, Page } from "@/components/page";
import { Empty, QueryState } from "@/components/query-state";
import { Button } from "@/components/ui/button";
import { VirtualServerTable } from "@/components/virtual-server-table";
import { useCan } from "@/hooks/use-me";
import { useStatus } from "@/hooks/use-status";
import { editPath } from "@/lib/parts";
import { Role } from "@/types/status";

export function VirtualServersPage() {
  const t = useTranslations("virtualServers");
  const query = useStatus();
  const isAdmin = useCan(Role.Admin);
  const actions = isAdmin && (
    <>
      <Button asChild>
        <Link to={editPath("virtual_servers")}>
          <PlusIcon />
          {t("add")}
        </Link>
      </Button>
      <Button asChild variant="outline">
        <Link to={editPath("streams")}>
          <PlusIcon />
          {t("addStream")}
        </Link>
      </Button>
    </>
  );
  return (
    <Page title={t("title")} about={t("about")} actions={actions}>
      <Block title={t("all")}>
        <QueryState query={query}>
          {({ status, samples }) =>
            status.virtual_servers.length > 0 ? (
              <VirtualServerTable servers={status.virtual_servers} samples={samples} />
            ) : (
              <Empty>{t("none")}</Empty>
            )
          }
        </QueryState>
      </Block>
    </Page>
  );
}
