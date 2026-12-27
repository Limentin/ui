import { useTranslations } from "use-intl";

import { diffLines, type LineKind } from "@/lib/diff";
import { cn } from "@/lib/utils";

const LOOKS: Record<LineKind, { sign: string; look: string }> = {
  same: { sign: " ", look: "" },
  added: { sign: "+", look: "bg-good/15" },
  removed: { sign: "−", look: "bg-critical/15" },
  skipped: { sign: " ", look: "text-muted-foreground bg-muted" },
};

/** What is different between two configs. */
export function DiffView({ before, after }: { before: string; after: string }) {
  const t = useTranslations("diff");
  const lines = diffLines(before, after);
  if (lines.length === 0) return <p className="py-2 text-muted-foreground">{t("nothing")}</p>;
  return (
    <div
      role="region"
      aria-label={t("title")}
      tabIndex={0}
      className="max-h-[60dvh] custom-scrollbar overflow-auto rounded-md border font-mono text-xs leading-5"
    >
      <div className="w-max min-w-full">
        {lines.map(({ kind, text }, index) => (
          <div key={index} className={cn("flex px-3 whitespace-pre", LOOKS[kind].look)}>
            <span className="w-4 shrink-0 select-none">{LOOKS[kind].sign}</span>
            {kind === "skipped" ? t("skipped", { count: Number(text) }) : text || " "}
          </div>
        ))}
      </div>
    </div>
  );
}
