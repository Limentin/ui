import {
  ActivityIcon,
  AwardIcon,
  BoxesIcon,
  FileCodeIcon,
  GaugeIcon,
  GlobeIcon,
  HistoryIcon,
  SlidersHorizontalIcon,
  TableIcon,
} from "lucide-react";
import { NavLink, Outlet } from "react-router";
import { useTranslations } from "use-intl";

import { saveConfig } from "@/api/gateway";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { useChange } from "@/hooks/use-change";
import { useCan, useMe } from "@/hooks/use-me";
import { useStatus } from "@/hooks/use-status";
import { cn } from "@/lib/utils";
import { Role } from "@/types/status";

const PAGES = [
  { to: "/", name: "overview", Icon: GaugeIcon },
  { to: "/virtual-servers", name: "virtualServers", Icon: GlobeIcon },
  { to: "/pools", name: "pools", Icon: BoxesIcon },
  { to: "/traffic", name: "traffic", Icon: ActivityIcon },
  { to: "/certificates", name: "certificates", Icon: AwardIcon },
  { to: "/tables", name: "tables", Icon: TableIcon },
  { to: "/settings", name: "settings", Icon: SlidersHorizontalIcon },
  { to: "/config", name: "config", Icon: FileCodeIcon },
  { to: "/history", name: "history", Icon: HistoryIcon },
] as const;

export function Layout() {
  const t = useTranslations("layout");
  const { data: me } = useMe();
  return (
    <div className="mx-auto flex min-h-dvh max-w-7xl flex-col md:flex-row">
      <aside className="shrink-0 border-b p-3 md:sticky md:top-0 md:h-dvh md:w-52 md:border-r md:border-b-0">
        <p className="mb-3 px-3 pt-1 text-base font-semibold">{t("name")}</p>
        <nav aria-label={t("pages")}>
          <ul className="flex custom-scrollbar gap-1 overflow-x-auto md:grid">
            {PAGES.map(({ to, name, Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={to === "/"}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-2 rounded-md px-3 py-2 whitespace-nowrap outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
                      isActive && "bg-accent font-medium",
                    )
                  }
                >
                  <Icon aria-hidden className="size-4" />
                  {t(name)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        {me && (
          <p className="mt-4 hidden px-3 text-xs text-muted-foreground md:block">
            {me.name ? t("you", { name: me.name, role: t(me.role) }) : t("socket")}
            <br />
            {t("program", { version: me.program })}
          </p>
        )}
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-6">
        <GatewayNotices />
        <Outlet />
      </main>
    </div>
  );
}

function GatewayNotices() {
  const t = useTranslations("layout");
  const { data, error } = useStatus();
  const save = useChange(saveConfig);
  const isAdmin = useCan(Role.Admin);
  if (error) {
    return (
      <Notice kind="critical" className="mb-4">
        {t("lost", { reason: error.message })}
      </Notice>
    );
  }
  if (!data || data.status.config.saved) return null;
  const button = (
    <Button size="sm" disabled={save.isPending} onClick={() => save.mutate(undefined)}>
      {t("save")}
    </Button>
  );
  return (
    <Notice kind="warning" className="mb-4" action={isAdmin && button}>
      {t("unsaved")}
    </Notice>
  );
}
