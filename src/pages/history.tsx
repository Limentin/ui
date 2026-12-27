import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslations } from "use-intl";

import { getChanges, getHistory, getVersion, returnTo } from "@/api/gateway";
import { Confirm } from "@/components/confirm";
import { DiffView } from "@/components/diff-view";
import { Block, Page } from "@/components/page";
import { Empty, QueryState } from "@/components/query-state";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useChange } from "@/hooks/use-change";
import { useCan } from "@/hooks/use-me";
import { formatAgo } from "@/lib/format";
import type { Change, Version } from "@/types/config";
import { Role } from "@/types/status";

export function HistoryPage() {
  const t = useTranslations("history");
  const history = useQuery({ queryKey: ["history"], queryFn: getHistory });
  const changes = useQuery({ queryKey: ["changes"], queryFn: getChanges });
  return (
    <Page title={t("title")} about={t("about")}>
      <Block title={t("versions")}>
        <QueryState query={history}>{(all) => <Versions all={all} />}</QueryState>
      </Block>
      <Block title={t("changes")}>
        <QueryState query={changes}>
          {(all) => (all.length > 0 ? <Changes all={all} /> : <Empty>{t("noChanges")}</Empty>)}
        </QueryState>
      </Block>
    </Page>
  );
}

function Versions({ all }: { all: Version[] }) {
  const t = useTranslations("history");
  const isAdmin = useCan(Role.Admin);
  const [open, setOpen] = useState<number | null>(null);
  const goBack = useChange(returnTo);
  const older = open === null ? undefined : all[all.findIndex((one) => one.version === open) + 1];
  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("version")}</TableHead>
            <TableHead>{t("from")}</TableHead>
            <TableHead>{t("when")}</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {all.map(({ version, from, seconds_ago }, index) => (
            <TableRow key={version}>
              <TableCell className="tabular-nums">
                {index === 0 ? t("inUse", { version }) : version}
              </TableCell>
              <TableCell>{from}</TableCell>
              <TableCell>{formatAgo(seconds_ago)}</TableCell>
              <TableCell>
                <div className="flex justify-end gap-2">
                  {index < all.length - 1 && (
                    <Button
                      variant="outline"
                      size="sm"
                      aria-expanded={open === version}
                      onClick={() => setOpen(open === version ? null : version)}
                    >
                      {t("look")}
                    </Button>
                  )}
                  {isAdmin && index > 0 && (
                    <Confirm
                      trigger={
                        <Button variant="outline" size="sm">
                          {t("goBack")}
                        </Button>
                      }
                      title={t("goBackTitle", { version })}
                      description={t("goBackAbout")}
                      action={t("goBack")}
                      onConfirm={() => goBack.mutate(version)}
                    />
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {open !== null && older && <WhatChanged before={older.version} after={open} />}
    </>
  );
}

function WhatChanged({ before, after }: { before: number; after: number }) {
  const t = useTranslations("history");
  const query = useQuery({
    queryKey: ["version", before, after],
    queryFn: () => Promise.all([getVersion(before), getVersion(after)]),
    staleTime: Infinity,
  });
  return (
    <div className="mt-4">
      <h3 className="mb-2 font-medium">{t("changedIn", { version: after })}</h3>
      <QueryState query={query}>{([old, now]) => <DiffView before={old} after={now} />}</QueryState>
    </div>
  );
}

const time = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "medium" });

function Changes({ all }: { all: Change[] }) {
  const t = useTranslations("history");
  return (
    <div className="max-h-120 custom-scrollbar overflow-y-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("when")}</TableHead>
            <TableHead>{t("who")}</TableHead>
            <TableHead>{t("did")}</TableHead>
            <TableHead>{t("result")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {all.map((one, index) => (
            <TableRow key={index}>
              <TableCell className="whitespace-nowrap tabular-nums">
                {time.format(new Date(one.at))}
              </TableCell>
              <TableCell className="whitespace-nowrap">
                {t("whoFrom", { who: one.who, from: one.from })}
              </TableCell>
              <TableCell>
                <code className="text-xs">{one.did}</code>
                {one.with && (
                  <p className="max-w-xl truncate font-mono text-xs text-muted-foreground">
                    {one.with}
                  </p>
                )}
              </TableCell>
              <TableCell className="text-xs">
                {one.refused
                  ? t("refused", { reason: one.refused })
                  : t("became", { version: one.config })}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
