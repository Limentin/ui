import { LoaderCircleIcon } from "lucide-react";
import { useTranslations } from "use-intl";

export function Loading() {
  const t = useTranslations("common");
  return (
    <div role="status" className="flex items-center gap-2 py-8 text-muted-foreground">
      <LoaderCircleIcon className="size-4 animate-spin" />
      {t("loading")}
    </div>
  );
}
