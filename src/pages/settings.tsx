import { useQuery } from "@tanstack/react-query";
import { PlusIcon } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { useTranslations } from "use-intl";

import { getConfigParts, getSchema } from "@/api/gateway";
import { About } from "@/components/about";
import { Block, Page } from "@/components/page";
import { Empty, QueryState } from "@/components/query-state";
import { TextLink } from "@/components/text-link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCan } from "@/hooks/use-me";
import { editPath, nameOf, type Setting, settingsOf, titleOf } from "@/lib/parts";
import type { Json } from "@/types/config";
import { Role } from "@/types/status";

/** Everything that the config can say, with what it says now. */
export function SettingsPage() {
  const t = useTranslations("settings");
  const [search, setSearch] = useState("");
  const query = useQuery({
    queryKey: ["config", "settings"],
    queryFn: async () => {
      const [schema, parts] = await Promise.all([getSchema(), getConfigParts()]);
      return { settings: settingsOf(schema), parts };
    },
  });
  return (
    <Page title={t("title")} about={t("about")}>
      <Input
        type="search"
        aria-label={t("search")}
        placeholder={t("search")}
        className="max-w-80"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      <QueryState query={query}>
        {({ settings, parts }) => {
          const wanted = search.toLowerCase().trim();
          const found = settings.filter(({ name, about }) =>
            `${name} ${titleOf(name)} ${about}`.toLowerCase().includes(wanted),
          );
          if (found.length === 0) return <Empty>{t("none")}</Empty>;
          return (
            <div className="grid gap-4 lg:grid-cols-2">
              {found.map((setting) => (
                <SettingBlock key={setting.name} setting={setting} value={parts[setting.name]} />
              ))}
            </div>
          );
        }}
      </QueryState>
    </Page>
  );
}

function SettingBlock({ setting, value }: { setting: Setting; value: Json | undefined }) {
  const t = useTranslations("settings");
  const isAdmin = useCan(Role.Admin);
  const entries = setting.key !== null && Array.isArray(value) ? value : [];
  const isSet = setting.key === null && value !== undefined;
  const add = isAdmin && !isSet && (
    <Button asChild variant="outline" size="sm">
      <Link to={editPath(setting.name)}>
        <PlusIcon />
        {t("add")}
      </Link>
    </Button>
  );
  return (
    <Block title={titleOf(setting.name)} actions={add}>
      <About text={setting.about} />
      {isSet && (
        <p className="mt-2">
          <TextLink to={editPath(setting.name)}>{t("open")}</TextLink>
        </p>
      )}
      {entries.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {entries.map((entry) => {
            const name = nameOf(setting, entry);
            return (
              <li key={name}>
                <TextLink to={editPath(setting.name, name)}>{name}</TextLink>
              </li>
            );
          })}
        </ul>
      )}
    </Block>
  );
}
