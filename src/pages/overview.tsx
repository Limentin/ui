import { useTranslations } from "use-intl";

import { LineChart } from "@/components/line-chart";
import { Notice } from "@/components/notice";
import { Block, Page } from "@/components/page";
import { Empty, QueryState } from "@/components/query-state";
import { Stat } from "@/components/stat";
import { TextLink } from "@/components/text-link";
import { VirtualServerTable } from "@/components/virtual-server-table";
import { useStatus } from "@/hooks/use-status";
import { formatCount, formatRate } from "@/lib/format";
import { type Problem, problemsOf } from "@/lib/problems";
import { latest, ratesOf, sumOf } from "@/lib/rates";
import { ServerState } from "@/types/status";

export function OverviewPage() {
  const t = useTranslations("overview");
  const query = useStatus();
  return (
    <Page title={t("title")}>
      <QueryState query={query}>
        {({ status, samples }) => {
          const names = status.virtual_servers.map(({ name }) => name);
          const total = (what: "requests" | "refused") =>
            sumOf(names.map((name) => ratesOf(samples, what, name)));
          const servers = status.pools.flatMap((pool) => pool.servers);
          const up = servers.filter(({ state }) => state === ServerState.Up);
          const active = status.virtual_servers.reduce((sum, one) => sum + one.active, 0);
          const requests = total("requests");
          return (
            <>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Stat label={t("rate")} value={formatRate(latest(requests))} />
                <Stat label={t("refused")} value={formatRate(latest(total("refused")))} />
                <Stat label={t("active")} value={formatCount(active)} />
                <Stat
                  label={t("servers")}
                  value={t("upOf", { up: up.length, all: servers.length })}
                />
              </div>
              <Problems problems={problemsOf(status)} />
              <Block title={t("requests")}>
                <LineChart
                  label={t("requests")}
                  series={[{ name: t("perSecond"), points: requests }]}
                />
              </Block>
              <Block title={t("virtualServers")}>
                {names.length > 0 ? (
                  <VirtualServerTable servers={status.virtual_servers} samples={samples} />
                ) : (
                  <Empty>{t("noVirtualServers")}</Empty>
                )}
              </Block>
            </>
          );
        }}
      </QueryState>
    </Page>
  );
}

function isWarning({ kind }: Problem): boolean {
  return kind === "certificate" || kind === "trouble";
}

function Problems({ problems }: { problems: Problem[] }) {
  const t = useTranslations("overview");
  if (problems.length === 0) return <Notice kind="good">{t("allWell")}</Notice>;
  return (
    <ul className="grid gap-2">
      {problems.map((problem) => (
        <li key={JSON.stringify(problem)}>
          <Notice
            kind={isWarning(problem) ? "warning" : "critical"}
            action={<TextLink to={PLACES[problem.kind]}>{t("see")}</TextLink>}
          >
            {t(`problems.${problem.kind}`, { ...problem })}
          </Notice>
        </li>
      ))}
    </ul>
  );
}

const PLACES = {
  virtualServer: "/virtual-servers",
  server: "/pools",
  trouble: "/pools",
  certificate: "/certificates",
} as const;
