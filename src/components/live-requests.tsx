import { useMutation } from "@tanstack/react-query";
import { CircleXIcon } from "lucide-react";
import { type FormEvent, Fragment, useId, useRef, useState } from "react";
import { useTranslations } from "use-intl";

import { capture } from "@/api/gateway";
import { Notice } from "@/components/notice";
import { Block } from "@/components/page";
import { Empty } from "@/components/query-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Captured } from "@/types/config";

const COUNT = 50;
const SECONDS = 10;

/** Watches the next requests, one by one. */
export function LiveRequests() {
  const t = useTranslations("live");
  const [when, setWhen] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const stop = useRef<AbortController>(null);
  const id = useId();
  const watch = useMutation({
    mutationFn: () => {
      stop.current = new AbortController();
      const options = { count: COUNT, seconds: SECONDS, when: when.trim() || undefined };
      return capture(options, stop.current.signal);
    },
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setOpen(null);
    watch.mutate();
  };
  return (
    <Block title={t("title")}>
      <p className="mb-3 text-muted-foreground">{t("about", { count: COUNT, seconds: SECONDS })}</p>
      <form onSubmit={submit} className="mb-3 flex flex-wrap items-end gap-2">
        <div className="grid min-w-60 flex-1 gap-1.5">
          <Label htmlFor={id}>{t("when")}</Label>
          <Input
            id={id}
            className="font-mono text-xs"
            placeholder={t("whenExample")}
            value={when}
            onChange={(event) => setWhen(event.target.value)}
          />
        </div>
        {watch.isPending ? (
          <Button variant="outline" onClick={() => stop.current?.abort()}>
            {t("stop")}
          </Button>
        ) : (
          <Button type="submit">{t("watch")}</Button>
        )}
      </form>
      {watch.isPending && <p role="status">{t("watching")}</p>}
      {watch.error && watch.error.name !== "AbortError" && (
        <Notice kind="critical">{watch.error.message}</Notice>
      )}
      {watch.data?.length === 0 && <Empty>{t("none")}</Empty>}
      {watch.data && watch.data.length > 0 && (
        <CapturedTable requests={watch.data} open={open} onOpen={setOpen} />
      )}
    </Block>
  );
}

interface CapturedTableProps {
  requests: Captured[];
  open: string | null;
  onOpen: (id: string | null) => void;
}

function CapturedTable({ requests, open, onOpen }: CapturedTableProps) {
  const t = useTranslations("live");
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("request")}</TableHead>
          <TableHead>{t("client")}</TableHead>
          <TableHead>{t("route")}</TableHead>
          <TableHead>{t("server")}</TableHead>
          <TableHead className="text-right">{t("status")}</TableHead>
          <TableHead className="text-right">{t("time")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {requests.map((one) => (
          <Fragment key={one.id}>
            <TableRow>
              <TableCell className="max-w-96">
                <Button
                  variant="link"
                  size="inline"
                  aria-expanded={open === one.id}
                  className="block max-w-full truncate font-mono text-xs"
                  onClick={() => onOpen(open === one.id ? null : one.id)}
                >
                  {one.request.method} {one.request.host}
                  {one.request.path}
                  {one.request.query ? `?${one.request.query}` : ""}
                </Button>
              </TableCell>
              <TableCell>{one.client}</TableCell>
              <TableCell>
                {one.virtual_server} {one.route}
              </TableCell>
              <TableCell>{one.answer?.server ?? t("gateway")}</TableCell>
              <TableCell className="text-right tabular-nums">
                <StatusCode status={one.answer?.status} />
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {t("milliseconds", { ms: one.milliseconds })}
              </TableCell>
            </TableRow>
            {open === one.id && (
              <TableRow>
                <TableCell colSpan={6}>
                  <div className="grid gap-4 py-2 md:grid-cols-3">
                    <Headers title={t("came")} headers={one.request.headers} />
                    <Headers title={t("sent")} headers={one.to_backend?.headers} />
                    <Headers title={t("answered")} headers={one.answer?.headers} />
                  </div>
                </TableCell>
              </TableRow>
            )}
          </Fragment>
        ))}
      </TableBody>
    </Table>
  );
}

/** Only what went wrong at the server stands out. */
function StatusCode({ status }: { status?: number }) {
  const t = useTranslations("live");
  if (status !== undefined && status < 500) return status;
  return (
    <span className="inline-flex items-center gap-1">
      <CircleXIcon aria-hidden className="size-3.5 text-critical" />
      {status ?? t("noAnswer")}
    </span>
  );
}

function Headers({ title, headers }: { title: string; headers?: Record<string, string> }) {
  const t = useTranslations("live");
  return (
    <section className="min-w-0">
      <h3 className="mb-1 text-xs font-medium">{title}</h3>
      {headers ? (
        <dl className="font-mono text-xs break-all">
          {Object.entries(headers).map(([name, value]) => (
            <div key={name}>
              <dt className="inline text-muted-foreground">{name}: </dt>
              <dd className="inline">{value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-xs text-muted-foreground">{t("nothing")}</p>
      )}
    </section>
  );
}
