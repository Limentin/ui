import { type FormEvent, useId, useState } from "react";
import { useTranslations } from "use-intl";

import { saveKey } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** For a console that is behind an API key. */
export function KeyForm({ onKey }: { onKey: () => void }) {
  const t = useTranslations("key");
  const [key, setKey] = useState("");
  const id = useId();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    saveKey(key.trim());
    onKey();
  };
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>{t("title")}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="grid gap-3">
            <p className="text-muted-foreground">{t("about")}</p>
            <Label htmlFor={id}>{t("label")}</Label>
            <Input
              id={id}
              type="password"
              autoComplete="off"
              autoFocus
              required
              value={key}
              onChange={(event) => setKey(event.target.value)}
            />
            <Button type="submit">{t("open")}</Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
