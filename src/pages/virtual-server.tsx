import { useNavigate, useParams } from "react-router";
import { useTranslations } from "use-intl";

import { LineChart } from "@/components/line-chart";
import { Block, Page } from "@/components/page";
import { PartEditor } from "@/components/part-editor";
import { Empty, QueryState } from "@/components/query-state";
import { StateBadge } from "@/components/state-badge";
import { useStatus } from "@/hooks/use-status";
import { ratesOf } from "@/lib/rates";

/** What isn't HTTP is a stream in the config. */
const STREAMS = ["tcp", "udp"];

export function VirtualServerPage() {
  const t = useTranslations("virtualServer");
  const { name = "" } = useParams();
  const navigate = useNavigate();
  const query = useStatus();
  return (
    <QueryState query={query}>
      {({ status, samples }) => {
        const server = status.virtual_servers.find((one) => one.name === name);
        if (!server) return <Empty>{t("missing", { name })}</Empty>;
        const series = (["requests", "refused"] as const).map((what) => ({
          name: t(what),
          points: ratesOf(samples, what, name),
        }));
        return (
          <Page title={name} about={server.listen.join(", ")}>
            <div>
              <StateBadge state={server.state} />
            </div>
            <Block title={t("traffic")}>
              <LineChart label={t("traffic")} series={series} />
            </Block>
            <Block title={t("settings")}>
              <PartEditor
                key={name}
                setting={STREAMS.includes(server.protocol) ? "streams" : "virtual_servers"}
                entry={name}
                onDone={(entry) => entry === null && void navigate("/virtual-servers")}
              />
            </Block>
          </Page>
        );
      }}
    </QueryState>
  );
}
