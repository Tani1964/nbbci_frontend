import { useEffect, useState } from "react";
import { liveService, nextGathering } from "./schedule.js";

/** Re-evaluates every minute so the page stays truthful if left open. */
function useTicking(fn) {
  const [value, setValue] = useState(() => fn());
  useEffect(() => {
    const id = setInterval(() => setValue(fn()), 60_000);
    return () => clearInterval(id);
  }, [fn]);
  return value;
}

export const useLiveService = () => useTicking(liveService);
export const useNextGathering = () => useTicking(nextGathering);
