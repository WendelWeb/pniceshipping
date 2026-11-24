import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * - New page → start at the top.
 * - URL with a hash (/#tarifs) → scroll to that section once it is rendered,
 *   including when arriving from another page.
 */
export function RouteEffects() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      let tries = 0;
      const tick = () => {
        const el = document.getElementById(id);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }
        if (tries++ < 20) window.setTimeout(tick, 60);
      };
      // wait for the page transition to mount the new content
      window.setTimeout(tick, 80);
      return;
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname, hash]);

  return null;
}
