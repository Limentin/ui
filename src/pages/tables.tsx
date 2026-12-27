import { useQuery } from "@tanstack/react-query";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useTranslations } from "use-intl";

import { changeTable, getConfigParts, getTable, purgeCache } from "@/api/gateway";
import { Confirm } from "@/components/confirm";
import { Block, Page } from "@/components/page";
import { Empty, QueryState } from "@/components/query-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { useStatus } from "@/hooks/use-status";
import { formatBytes, formatCount } from "@/lib/format";
import { isObject } from "@/lib/schema";
import { type Cache, Role } from "@/types/status";

/** A table can have very many entries, and nobody reads all of them. */
const MOST_ROWS = 200;

export function TablesPage() {
  const t = useTranslations("tables");
  const status = useStatus();
  const config = useQuery({ queryKey: ["config", "parts"], queryFn: getConfigParts });
  return (
    <Page title={t("title")} about={t("about")}>
      <QueryState query={config}>
        {(parts) => {
          const tables = Array.isArray(parts.tables) ? parts.tables.filter(isObject) : [];
          if (tables.length === 0) return <Empty>{t("none")}</Empty>;
          return tables.map(({ name }) => <OneTable key={String(name)} name={String(name)} />);
        }}
      </QueryState>
      <QueryState query={status}>
        {({ status: { caches } }) =>
          caches.length > 0 && (
            <Block title={t("caches")}>
              <CacheTable caches={caches} />
            </Block>
          )
        }
      </QueryState>
    </Page>
  );
}

function OneTable({ name }: { name: string }) {
  const t = useTranslations("tables");
  const isOperator = useCan(Role.Operator);
  const query = useQuery({ queryKey: ["table", name], queryFn: () => getTable(name) });
  const change = useChange((changes: Record<string, string | null>) => changeTable(name, changes));
  const [search, setSearch] = useState("");
  return (
    <Block title={name}>
      <QueryState query={query}>
        {(entries) => {
          const found = Object.entries(entries).filter((entry) =>
            entry.some((text) => text.toLowerCase().includes(search.toLowerCase())),
          );
          return (
            <div className="grid gap-3">
              <Input
                aria-label={t("search")}
                placeholder={t("search")}
                className="max-w-60"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("key")}</TableHead>
                    <TableHead>{t("value")}</TableHead>
                    {isOperator && <TableHead />}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {found.slice(0, MOST_ROWS).map(([key, value]) => (
                    <TableRow key={key}>
                      <TableCell className="font-mono text-xs break-all">{key}</TableCell>
                      <TableCell className="font-mono text-xs break-all">{value}</TableCell>
                      {isOperator && (
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={t("remove", { key })}
                            onClick={() => change.mutate({ [key]: null })}
                          >
                            <Trash2Icon />
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {found.length > MOST_ROWS && (
                <p className="text-xs text-muted-foreground">
                  {t("more", { shown: MOST_ROWS, all: found.length })}
                </p>
              )}
              {isOperator && <NewEntry onAdd={(entry) => change.mutate(entry)} />}
            </div>
          );
        }}
      </QueryState>
    </Block>
  );
}

function NewEntry({ onAdd }: { onAdd: (entry: Record<string, string>) => void }) {
  const t = useTranslations("tables");
  const [key, setKey] = useState("");
  const [value, setValue] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onAdd({ [key]: value });
    setKey("");
    setValue("");
  };
  return (
    <form onSubmit={submit} className="flex flex-wrap gap-2">
      <Input
        aria-label={t("key")}
        placeholder={t("key")}
        required
        className="max-w-60"
        value={key}
        onChange={(event) => setKey(event.target.value)}
      />
      <Input
        aria-label={t("value")}
        placeholder={t("value")}
        className="max-w-60"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <Button type="submit" variant="outline">
        <PlusIcon />
        {t("set")}
      </Button>
    </form>
  );
}

function CacheTable({ caches }: { caches: Cache[] }) {
  const t = useTranslations("tables");
  const isOperator = useCan(Role.Operator);
  const purge = useChange((cache: string) => purgeCache(cache, { all: true }));
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("cache")}</TableHead>
          <TableHead className="text-right">{t("hits")}</TableHead>
          <TableHead className="text-right">{t("entries")}</TableHead>
          <TableHead className="text-right">{t("memory")}</TableHead>
          <TableHead className="text-right">{t("disk")}</TableHead>
          {isOperator && <TableHead />}
        </TableRow>
      </TableHeader>
      <TableBody>
        {caches.map((cache) => {
          const asked = Object.values(cache.requests).reduce((sum, count) => sum + count, 0);
          return (
            <TableRow key={cache.name}>
              <TableCell>{cache.name}</TableCell>
              <TableCell className="text-right tabular-nums">
                {asked > 0
                  ? t("percent", { share: (cache.requests.hit ?? 0) / asked })
                  : t("unused")}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {formatCount(cache.entries + cache.entries_on_disk)}
              </TableCell>
              <TableCell className="text-right tabular-nums">{formatBytes(cache.bytes)}</TableCell>
              <TableCell className="text-right tabular-nums">
                {formatBytes(cache.bytes_on_disk)}
              </TableCell>
              {isOperator && (
                <TableCell className="text-right">
                  <Confirm
                    trigger={
                      <Button variant="outline" size="sm">
                        {t("purge")}
                      </Button>
                    }
                    title={t("purgeTitle", { cache: cache.name })}
                    description={t("purgeAbout")}
                    action={t("purge")}
                    onConfirm={() => purge.mutate(cache.name)}
                  />
                </TableCell>
              )}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
