import { useQuery } from "@tanstack/react-query";

import { getMe } from "@/api/gateway";
import { Role } from "@/types/status";

export function useMe() {
  return useQuery({ queryKey: ["me"], queryFn: getMe, staleTime: Infinity, retry: false });
}

const RANK = { [Role.Viewer]: 0, [Role.Operator]: 1, [Role.Admin]: 2 };

/** Whether to offer something. The gateway asks again, so this is no protection. */
export function useCan(role: Role): boolean {
  const { data } = useMe();
  return data !== undefined && RANK[data.role] >= RANK[role];
}
