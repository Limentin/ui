import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslations } from "use-intl";

import { ApiError } from "@/api/client";
import { deletePart, getConfig, getPart, getSchema, putPart, tryPart } from "@/api/gateway";
import { Confirm } from "@/components/confirm";
import { DiffView } from "@/components/diff-view";
import { Notice } from "@/components/notice";
import { QueryState } from "@/components/query-state";
import { JsonField, SchemaField } from "@/components/schema-form";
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
import { nameOf, type Setting, settingsOf, shapeOfPart, titleOf } from "@/lib/parts";
import { emptyValue } from "@/lib/schema";
import type { Applied, Json } from "@/types/config";
import { Role } from "@/types/status";

interface PartEditorProps {
  setting: string;
  /** Without one, it is a new entry, or a setting that has none. */
  entry?: string;
  onDone: (entry: string | null) => void;
}

/** Changes one part of the config, and shows what comes of it before it counts. */
export function PartEditor({ setting, entry, onDone }: PartEditorProps) {
  const t = useTranslations("editor");
  const query = useQuery({
    queryKey: ["part", setting, entry ?? null],
    queryFn: async () => {
      const found = settingsOf(await getSchema()).find(({ name }) => name === setting);
      if (!found) throw new Error(t("unknown", { setting }));
      const there = found.key === null || entry !== undefined ? await find(setting, entry) : null;
      return { setting: found, first: there ?? emptyValue(shapeOfPart(found)), isNew: !there };
    },
    // Somebody is typing here.
    refetchOnWindowFocus: false,
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
  });
  return (
    <QueryState query={query}>
      {(data) => <Editor key={query.dataUpdatedAt} {...data} entry={entry} onDone={onDone} />}
    </QueryState>
  );
}

/** A setting that isn't there yet can still be written. An entry that isn't there is a mistake. */
async function find(setting: string, entry?: string): Promise<Json | null> {
  try {
    return await getPart(setting, entry);
  } catch (error) {
    if (entry === undefined && error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

interface EditorProps extends Omit<PartEditorProps, "setting"> {
  setting: Setting;
  first: Json;
  isNew: boolean;
}

function Editor({ setting, first, isNew, entry, onDone }: EditorProps) {
  const t = useTranslations("editor");
  const isAdmin = useCan(Role.Admin);
  const [value, setValue] = useState(first);
  const [isJson, setIsJson] = useState(false);
  const [look, setLook] = useState<{ before: string; after: string; version: number } | null>(null);
  const [wrong, setWrong] = useState<string | null>(null);

  const isList = setting.key !== null;
  const name = isList ? (entry ?? nameOf(setting, value)) : undefined;
  const title = name || titleOf(setting.name);

  const apply = useChange(
    (version: number) => putPart(setting.name, name, value, { version, isNew }),
    () => onDone(name ?? null),
  );
  const remove = useChange<undefined, Applied>(
    () => deletePart(setting.name, entry),
    () => onDone(null),
  );
  const show = async () => {
    setWrong(null);
    try {
      const { text, version } = await getConfig();
      setLook({ before: text, after: await tryPart(setting.name, name, value, isNew), version });
    } catch (error) {
      setWrong(error instanceof Error ? error.message : String(error));
    }
  };

  const Field = isJson ? JsonField : SchemaField;
  return (
    <div className="grid gap-4">
      <fieldset disabled={!isAdmin} className="grid min-w-0 gap-4">
        <Field
          shape={shapeOfPart(setting)}
          value={value}
          onChange={setValue}
          label={title}
          fixed={!isNew && setting.key ? [setting.key] : []}
        />
      </fieldset>
      {wrong && <Notice kind="critical">{wrong}</Notice>}
      <div className="flex flex-wrap gap-2 border-t pt-4">
        {isAdmin && (
          <Button disabled={isNew && name === ""} onClick={() => void show()}>
            {t("look")}
          </Button>
        )}
        <Button variant="outline" onClick={() => setIsJson(!isJson)}>
          {isJson ? t("asForm") : t("asJson")}
        </Button>
        {isAdmin && !isNew && (
          <Confirm
            trigger={
              <Button variant="destructive" className="ml-auto">
                {t("remove")}
              </Button>
            }
            title={t("removeTitle", { name: title })}
            description={t("removeAbout")}
            action={t("remove")}
            onConfirm={() => remove.mutate(undefined)}
          />
        )}
      </div>
      <Dialog open={look !== null} onOpenChange={(isOpen) => !isOpen && setLook(null)}>
        {look && (
          <DialogContent className="max-w-3xl">
            <DialogTitle>{t("lookTitle")}</DialogTitle>
            <DialogDescription>{t("lookAbout")}</DialogDescription>
            <DiffView before={look.before} after={look.after} />
            <DialogFooter>
              <Button variant="outline" onClick={() => setLook(null)}>
                {t("back")}
              </Button>
              <Button
                disabled={apply.isPending || look.before === look.after}
                onClick={() => {
                  apply.mutate(look.version);
                  setLook(null);
                }}
              >
                {t("apply")}
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
