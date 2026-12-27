import { useTranslations } from "use-intl";

import { Page } from "@/components/page";
import { TextLink } from "@/components/text-link";

export function NotFoundPage() {
  const t = useTranslations("notFound");
  return (
    <Page title={t("title")}>
      <p>
        <TextLink to="/">{t("back")}</TextLink>
      </p>
    </Page>
  );
}
