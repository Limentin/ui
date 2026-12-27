import { PlusIcon, TriangleAlertIcon } from "lucide-react";
import { Link } from "react-router";
import { useTranslations } from "use-intl";

import { Block, Page } from "@/components/page";
import { Empty, QueryState } from "@/components/query-state";
import { TextLink } from "@/components/text-link";
import { Badge } from "@/components/ui/badge";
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
import { type Certificate, Role, type Tls } from "@/types/status";

export function CertificatesPage() {
  const t = useTranslations("certificates");
  const query = useStatus();
  const isAdmin = useCan(Role.Admin);
  const actions = isAdmin && (
    <Button asChild>
      <Link to={editPath("certificates")}>
        <PlusIcon />
        {t("add")}
      </Link>
    </Button>
  );
  return (
    <Page title={t("title")} about={t("about")} actions={actions}>
      <QueryState query={query}>
        {({ status }) => (
          <>
            <Block title={t("all")}>
              {status.certificates.length > 0 ? (
                <CertificateTable certificates={status.certificates} />
              ) : (
                <Empty>{t("none")}</Empty>
              )}
            </Block>
            {status.tls.length > 0 && (
              <Block title={t("connections")}>
                <TlsTable all={status.tls} />
              </Block>
            )}
          </>
        )}
      </QueryState>
    </Page>
  );
}

function CertificateTable({ certificates }: { certificates: Certificate[] }) {
  const t = useTranslations("certificates");
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("name")}</TableHead>
          <TableHead>{t("hosts")}</TableHead>
          <TableHead>{t("issuer")}</TableHead>
          <TableHead>{t("key")}</TableHead>
          <TableHead className="text-right">{t("daysLeft")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {certificates.map((one) => (
          <TableRow key={one.name}>
            <TableCell>
              <TextLink to={editPath("certificates", one.name)}>{one.name}</TextLink>
            </TableCell>
            <TableCell>{one.hosts.join(", ")}</TableCell>
            <TableCell className="text-muted-foreground">{one.issuer}</TableCell>
            <TableCell>
              {one.key} {one.post_quantum && <Badge>{t("postQuantum")}</Badge>}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {one.ends_soon ? (
                <Badge className="[&_svg]:text-warning">
                  <TriangleAlertIcon aria-hidden />
                  {t("endsSoon", { days: one.days_left })}
                </Badge>
              ) : (
                one.days_left
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function TlsTable({ all }: { all: Tls[] }) {
  const t = useTranslations("certificates");
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("address")}</TableHead>
          <TableHead>{t("protocol")}</TableHead>
          <TableHead className="text-right">{t("count")}</TableHead>
          <TableHead className="text-right">{t("withPostQuantum")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {all.map((one) => (
          <TableRow key={`${one.address} ${one.http3}`}>
            <TableCell>{one.address}</TableCell>
            <TableCell>{one.http3 ? t("http3") : t("tls")}</TableCell>
            <TableCell className="text-right tabular-nums">
              {formatCount(one.connections)}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {one.connections > 0
                ? t("percent", { share: one.post_quantum / one.connections })
                : t("noneYet")}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
