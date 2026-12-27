import { useTranslations } from "use-intl";

import { Explain } from "@/components/explain";
import { LineChart } from "@/components/line-chart";
import { LiveRequests } from "@/components/live-requests";
import { Block, Page } from "@/components/page";
import { QueryState } from "@/components/query-state";
import { useCan } from "@/hooks/use-me";
import { useStatus } from "@/hooks/use-status";
import { ratesOf } from "@/lib/rates";
import { Role } from "@/types/status";

export function TrafficPage() {
  const t = useTranslations("traffic");
  const query = useStatus();
  const isOperator = useCan(Role.Operator);
  return (
    <Page title={t("title")}>
      <QueryState query={query}>
        {({ status, samples }) => (
          <div className="grid gap-4 xl:grid-cols-2">
            {(["requests", "refused"] as const).map((what) => (
              <Block key={what} title={t(what)}>
                <LineChart
                  label={t(what)}
                  series={status.virtual_servers.map(({ name }) => ({
                    name,
                    points: ratesOf(samples, what, name),
                  }))}
                />
              </Block>
            ))}
          </div>
        )}
      </QueryState>
      {isOperator && <LiveRequests />}
      <Explain />
    </Page>
  );
}
