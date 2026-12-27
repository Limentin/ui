import { useNavigate, useParams } from "react-router";
import { useTranslations } from "use-intl";

import { Block, Page } from "@/components/page";
import { PartEditor } from "@/components/part-editor";
import { titleOf } from "@/lib/parts";

export function EditPage() {
  const t = useTranslations("edit");
  const { setting = "", entry } = useParams();
  const navigate = useNavigate();
  return (
    <Page title={entry ?? titleOf(setting)} about={entry && titleOf(setting)}>
      <Block title={t("settings")}>
        <PartEditor
          key={`${setting}/${entry ?? ""}`}
          setting={setting}
          entry={entry}
          onDone={() => void navigate(-1)}
        />
      </Block>
    </Page>
  );
}
