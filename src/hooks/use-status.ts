import { useQuery } from "@tanstack/react-query";

import { getStatus } from "@/api/gateway";
import { type Sample, sampleOf, withSample } from "@/lib/rates";
import type { Status } from "@/types/status";

const KEY = ["status"];
const EVERY = 2000;

interface Watched {
  status: Status;
  samples: Sample[];
}

/** The status, asked again and again, with what is needed to say how much comes each second. */
export function useStatus() {
  return useQuery({
    queryKey: KEY,
    queryFn: async ({ client }): Promise<Watched> => {
      const status = await getStatus();
      const before = client.getQueryData<Watched>(KEY)?.samples ?? [];
      return { status, samples: withSample(before, sampleOf(status, Date.now())) };
    },
    refetchInterval: EVERY,
  });
}
