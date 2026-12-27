import { PlusIcon } from "lucide-react";
import { Link } from "react-router";
import { useTranslations } from "use-intl";

import { Block, Page } from "@/components/page";
import { Empty, QueryState } from "@/components/query-state";
import { AddServer, ServerActions } from "@/components/server-actions";
import { StateBadge } from "@/components/state-badge";
import { TextLink } from "@/components/text-link";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCan } from "@/hooks/use-me";
import { useStatus } from "@/hooks/use-status";
import { formatCount } from "@/lib/format";
import { editPath } from "@/lib/parts";
import { why } from "@/lib/problems";
import { type Pool, Role } from "@/types/status";

export function PoolsPage() {
  const t = useTranslations("pools");
  const query = useStatus();
  const isAdmin = useCan(Role.Admin);
  const actions = isAdmin && (
    <Button asChild>
      <Link to={editPath("pools")}>
        <PlusIcon />
        {t("add")}
      </Link>
    </Button>
  );
  return (
    <Page title={t("title")} about={t("about")} actions={actions}>
      <QueryState query={query}>
        {({ status }) =>
          status.pools.length > 0 ? (
            status.pools.map((pool) => <PoolBlock key={pool.name} pool={pool} />)
          ) : (
            <Empty>{t("none")}</Empty>
          )
        }
      </QueryState>
    </Page>
  );
}

function PoolBlock({ pool }: { pool: Pool }) {
  const t = useTranslations("pools");
  const isOperator = useCan(Role.Operator);
  const isAdmin = useCan(Role.Admin);
  const actions = (
    <div className="flex items-center gap-3">
      {pool.waiting > 0 && <span>{t("waiting", { count: pool.waiting })}</span>}
      <TextLink to={editPath("pools", pool.name)}>{t("settings")}</TextLink>
      {isAdmin && <AddServer pool={pool.name} />}
    </div>
  );
  return (
    <Block title={pool.name} actions={actions}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("server")}</TableHead>
            <TableHead>{t("state")}</TableHead>
            <TableHead className="text-right">{t("weight")}</TableHead>
            <TableHead className="text-right">{t("active")}</TableHead>
            <TableHead className="text-right">{t("requests")}</TableHead>
            <TableHead className="text-right">{t("failures")}</TableHead>
            <TableHead className="text-right">{t("latency")}</TableHead>
            {isOperator && <TableHead className="text-right">{t("actions")}</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {pool.servers.map((server) => (
            <TableRow key={server.address}>
              <TableCell>
                {server.address}
                {server.group > 0 && (
                  <span className="ml-2 text-xs text-muted-foreground">
                    {t("spare", { group: server.group })}
                  </span>
                )}
              </TableCell>
              <TableCell>
                <StateBadge state={server.state} />
                {why(server) && <p className="mt-1 text-xs text-muted-foreground">{why(server)}</p>}
              </TableCell>
              <TableCell className="text-right tabular-nums">{server.weight}</TableCell>
              <TableCell className="text-right tabular-nums">
                {formatCount(server.active)}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {formatCount(server.requests)}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {formatCount(server.failures)}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {t("milliseconds", { ms: server.latency_ms })}
              </TableCell>
              {isOperator && (
                <TableCell>
                  <ServerActions pool={pool.name} server={server} />
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Block>
  );
}
