import { useMutation } from "@tanstack/react-query";
import { type FormEvent, useId, useState } from "react";
import { useTranslations } from "use-intl";

import { explain } from "@/api/gateway";
import { Notice } from "@/components/notice";
import { Block } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const METHODS = ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"];

/** Asks what the config would do with a request, without sending one. */
export function Explain() {
  const t = useTranslations("explain");
  const [method, setMethod] = useState("GET");
  const [url, setUrl] = useState("");
  const id = useId();
  const ask = useMutation({ mutationFn: () => explain({ method, url: url.trim(), headers: {} }) });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    ask.mutate();
  };
  return (
    <Block title={t("title")}>
      <p className="mb-3 text-muted-foreground">{t("about")}</p>
      <form onSubmit={submit} className="mb-3 flex flex-wrap items-end gap-2">
        <NativeSelect
          aria-label={t("method")}
          className="w-fit"
          value={method}
          onChange={(event) => setMethod(event.target.value)}
        >
          {METHODS.map((one) => (
            <option key={one}>{one}</option>
          ))}
        </NativeSelect>
        <div className="grid min-w-60 flex-1 gap-1.5">
          <Label htmlFor={id}>{t("url")}</Label>
          <Input
            id={id}
            required
            placeholder={t("urlExample")}
            value={url}
            onChange={(event) => setUrl(event.target.value)}
          />
        </div>
        <Button type="submit" disabled={ask.isPending}>
          {t("ask")}
        </Button>
      </form>
      {ask.error && <Notice kind="critical">{ask.error.message}</Notice>}
      {ask.data && (
        <pre className="custom-scrollbar overflow-x-auto rounded-md bg-muted p-3 text-xs">
          {ask.data}
        </pre>
      )}
    </Block>
  );
}
