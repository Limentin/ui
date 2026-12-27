import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTranslations } from "use-intl";

import type { Applied } from "@/types/config";

/** Changes something, says how it went, and asks for everything on the page again. */
export function useChange<T, R>(change: (what: T) => Promise<R>, done?: (result: R) => void) {
  const t = useTranslations("change");
  const queries = useQueryClient();
  return useMutation({
    mutationFn: change,
    onSuccess: async (result) => {
      const notes = isApplied(result) ? result.notes : [];
      toast.success(isApplied(result) ? t("applied", { version: result.version }) : t("done"), {
        description: notes.length > 0 ? notes.join("\n") : undefined,
      });
      await queries.invalidateQueries();
      done?.(result);
    },
    onError: (error) => toast.error(t("refused"), { description: error.message }),
  });
}

function isApplied(result: unknown): result is Applied {
  return typeof result === "object" && result !== null && "version" in result && "notes" in result;
}
