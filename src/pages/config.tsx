import { StreamLanguage } from "@codemirror/language";
import { toml } from "@codemirror/legacy-modes/mode/toml";
import { useQuery } from "@tanstack/react-query";
import CodeMirror from "@uiw/react-codemirror";
import { useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { useTranslations } from "use-intl";

import { checkConfig, getConfig, putConfig } from "@/api/gateway";
import { DiffView } from "@/components/diff-view";
import { Notice } from "@/components/notice";
import { Block, Page } from "@/components/page";
import { QueryState } from "@/components/query-state";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import { useChange } from "@/hooks/use-change";
import { useCan } from "@/hooks/use-me";
import { Role } from "@/types/status";

const EXTENSIONS = [StreamLanguage.define(toml)];

export function ConfigPage() {
  const t = useTranslations("config");
  const query = useQuery({
    queryKey: ["config", "text"],
    queryFn: getConfig,
    refetchOnWindowFocus: false,
  });
  return (
    <Page title={t("title")} about={t("about")}>
      <QueryState query={query}>
        {(config) => <ConfigEditor key={config.version} {...config} />}
      </QueryState>
    </Page>
  );
}

function ConfigEditor({ text: now, version }: { text: string; version: number }) {
  const t = useTranslations("config");
  const isAdmin = useCan(Role.Admin);
  const isDark = useIsDark();
  const [text, setText] = useState(now);
  const [wrong, setWrong] = useState<string | null>(null);
  const [isLooking, setIsLooking] = useState(false);
  const apply = useChange((next: string) => putConfig(next, version));

  /** Only what the gateway would accept is shown as a change. */
  const check = async (then: () => void) => {
    try {
      await checkConfig(text);
      setWrong(null);
      then();
    } catch (error) {
      setWrong(error instanceof Error ? error.message : String(error));
    }
  };
  return (
    <Block
      title={t("version", { version })}
      actions={
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void check(() => toast.success(t("fine")))}
          >
            {t("check")}
          </Button>
          {isAdmin && (
            <Button
              size="sm"
              disabled={text === now}
              onClick={() => void check(() => setIsLooking(true))}
            >
              {t("look")}
            </Button>
          )}
        </div>
      }
    >
      {wrong && (
        <Notice kind="critical" className="mb-3 font-mono text-xs">
          {wrong}
        </Notice>
      )}
      <CodeMirror
        aria-label={t("title")}
        value={text}
        onChange={setText}
        readOnly={!isAdmin}
        theme={isDark ? "dark" : "light"}
        extensions={EXTENSIONS}
        maxHeight="70dvh"
        className="overflow-hidden rounded-md border text-xs"
      />
      <Dialog open={isLooking} onOpenChange={setIsLooking}>
        <DialogContent className="max-w-3xl">
          <DialogTitle>{t("lookTitle")}</DialogTitle>
          <DialogDescription>{t("lookAbout")}</DialogDescription>
          <DiffView before={now} after={text} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsLooking(false)}>
              {t("back")}
            </Button>
            <Button
              disabled={apply.isPending}
              onClick={() => {
                setIsLooking(false);
                apply.mutate(text);
              }}
            >
              {t("apply")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Block>
  );
}

const DARK = "(prefers-color-scheme: dark)";

function useIsDark(): boolean {
  return useSyncExternalStore(
    (changed) => {
      const query = window.matchMedia(DARK);
      query.addEventListener("change", changed);
      return () => query.removeEventListener("change", changed);
    },
    () => window.matchMedia(DARK).matches,
  );
}
