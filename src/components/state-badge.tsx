import {
  CircleCheckIcon,
  CircleDashedIcon,
  CircleOffIcon,
  CirclePauseIcon,
  CircleXIcon,
  LogOutIcon,
} from "lucide-react";
import { useTranslations } from "use-intl";

import { Badge } from "@/components/ui/badge";
import { ServerState } from "@/types/status";

const LOOKS = {
  [ServerState.Up]: { Icon: CircleCheckIcon, color: "[&_svg]:text-good" },
  [ServerState.Unproven]: { Icon: CircleDashedIcon, color: "[&_svg]:text-muted-foreground" },
  [ServerState.Down]: { Icon: CircleXIcon, color: "[&_svg]:text-critical" },
  [ServerState.Paused]: { Icon: CirclePauseIcon, color: "[&_svg]:text-warning" },
  [ServerState.Drain]: { Icon: LogOutIcon, color: "[&_svg]:text-warning" },
  [ServerState.Offline]: { Icon: CircleOffIcon, color: "[&_svg]:text-muted-foreground" },
  [ServerState.Off]: { Icon: CircleOffIcon, color: "[&_svg]:text-muted-foreground" },
};

export function StateBadge({ state }: { state: string }) {
  const t = useTranslations("states");
  const known = Object.values(ServerState).find((one) => one === state) ?? ServerState.Off;
  const { Icon, color } = LOOKS[known];
  return (
    <Badge className={color}>
      <Icon aria-hidden />
      {t(known)}
    </Badge>
  );
}
