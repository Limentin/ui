import { useTranslations } from "use-intl";

import { StateBadge } from "@/components/state-badge";
import { TextLink } from "@/components/text-link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCount, formatRate } from "@/lib/format";
import { latest, ratesOf, type Sample } from "@/lib/rates";
import type { VirtualServer } from "@/types/status";

interface Props {
  servers: VirtualServer[];
  samples: Sample[];
}

export function VirtualServerTable({ servers, samples }: Props) {
  const t = useTranslations("virtualServers");
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("name")}</TableHead>
          <TableHead>{t("state")}</TableHead>
          <TableHead>{t("listen")}</TableHead>
          <TableHead className="text-right">{t("rate")}</TableHead>
          <TableHead className="text-right">{t("active")}</TableHead>
          <TableHead className="text-right">{t("requests")}</TableHead>
          <TableHead className="text-right">{t("refused")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {servers.map((server) => (
          <TableRow key={`${server.protocol} ${server.name}`}>
            <TableCell>
              <TextLink to={`/virtual-servers/${encodeURIComponent(server.name)}`}>
                {server.name}
              </TextLink>
            </TableCell>
            <TableCell>
              <StateBadge state={server.state} />
            </TableCell>
            <TableCell className="text-muted-foreground">
              {t("protocolAt", { protocol: server.protocol, listen: server.listen.join(", ") })}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {formatRate(latest(ratesOf(samples, "requests", server.name)))}
            </TableCell>
            <TableCell className="text-right tabular-nums">{formatCount(server.active)}</TableCell>
            <TableCell className="text-right tabular-nums">
              {formatCount(server.requests)}
            </TableCell>
            <TableCell className="text-right tabular-nums">{formatCount(server.refused)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
