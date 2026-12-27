import { PlusIcon, Trash2Icon } from "lucide-react";
import { type FormEvent, useId, useState } from "react";
import { useTranslations } from "use-intl";

import { addServer, changeServer, removeServer, type ServerChange } from "@/api/gateway";
import { Confirm } from "@/components/confirm";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input, NativeSelect } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useChange } from "@/hooks/use-change";
import { useCan } from "@/hooks/use-me";
import { Role, type Server, ServerState, WantedState } from "@/types/status";

interface ServerActionsProps {
  pool: string;
  server: Server;
}

/** Takes a server out, brings it back, or gives it another share. */
export function ServerActions({ pool, server }: ServerActionsProps) {
  const t = useTranslations("pools");
  const isAdmin = useCan(Role.Admin);
  const { address } = server;
  const change = useChange((what: ServerChange) => changeServer(pool, address, what));
  const remove = useChange(() => removeServer(pool, address));
  return (
    <div className="flex items-center justify-end gap-1">
      <NativeSelect
        aria-label={t("stateOf", { address })}
        className="h-8 w-fit"
        disabled={change.isPending}
        value={wantedState(server.state)}
        onChange={({ target }) => change.mutate({ state: target.value as WantedState })}
      >
        {Object.values(WantedState).map((state) => (
          <option key={state} value={state}>
            {t(`wanted.${state}`)}
          </option>
        ))}
      </NativeSelect>
      <Weight server={server} onChange={(weight) => change.mutate({ weight })} />
      {isAdmin && (
        <Confirm
          trigger={
            <Button variant="ghost" size="icon" aria-label={t("remove", { address })}>
              <Trash2Icon />
            </Button>
          }
          title={t("removeTitle", { address, pool })}
          description={t("removeAbout")}
          action={t("removeAction")}
          onConfirm={() => remove.mutate(undefined)}
        />
      )}
    </div>
  );
}

/** Up or down is what the gateway found, not what somebody chose. */
function wantedState(state: ServerState): WantedState {
  if (state === ServerState.Drain) return WantedState.Drain;
  return state === ServerState.Offline ? WantedState.Offline : WantedState.Enabled;
}

function Weight({ server, onChange }: { server: Server; onChange: (weight: number) => void }) {
  const t = useTranslations("pools");
  const [isOpen, setIsOpen] = useState(false);
  const [weight, setWeight] = useState(String(server.weight));
  const id = useId();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onChange(Number(weight));
    setIsOpen(false);
  };
  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          {t("weight")}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>{t("weightTitle", { address: server.address })}</DialogTitle>
        <DialogDescription>{t("weightAbout")}</DialogDescription>
        <form onSubmit={submit} className="grid gap-3">
          <Label htmlFor={id}>{t("weight")}</Label>
          <Input
            id={id}
            type="number"
            min={1}
            step={1}
            required
            value={weight}
            onChange={(event) => setWeight(event.target.value)}
          />
          <DialogFooter>
            <Button type="submit">{t("weightAction")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AddServer({ pool }: { pool: string }) {
  const t = useTranslations("pools");
  const [isOpen, setIsOpen] = useState(false);
  const [address, setAddress] = useState("");
  const [weight, setWeight] = useState("1");
  const ids = { address: useId(), weight: useId() };
  const add = useChange(
    () => addServer(pool, address.trim(), Number(weight)),
    () => {
      setIsOpen(false);
      setAddress("");
    },
  );
  const submit = (event: FormEvent) => {
    event.preventDefault();
    add.mutate(undefined);
  };
  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <PlusIcon />
          {t("addServer")}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>{t("addServerTitle", { pool })}</DialogTitle>
        <DialogDescription>{t("addServerAbout")}</DialogDescription>
        <form onSubmit={submit} className="grid gap-3">
          <Label htmlFor={ids.address}>{t("address")}</Label>
          <Input
            id={ids.address}
            placeholder={t("addressExample")}
            required
            value={address}
            onChange={(event) => setAddress(event.target.value)}
          />
          <Label htmlFor={ids.weight}>{t("weight")}</Label>
          <Input
            id={ids.weight}
            type="number"
            min={1}
            step={1}
            required
            value={weight}
            onChange={(event) => setWeight(event.target.value)}
          />
          <DialogFooter>
            <Button type="submit" disabled={add.isPending}>
              {t("addServer")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
