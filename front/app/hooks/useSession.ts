import { useEffect, useState } from "react";
import { useAuth } from "./useAuth";

/** Sessão do site. O store não reidrata sozinho (SSG): ready diz quando já leu o storage. */
export function useSession() {
  const [ready, setReady] = useState(false);
  const token = useAuth((s) => s.token);
  const user = useAuth((s) => s.user);

  useEffect(() => {
    if (!useAuth.persist.hasHydrated()) useAuth.persist.rehydrate();
    setReady(true);
  }, []);

  return { ready, token, user };
}
