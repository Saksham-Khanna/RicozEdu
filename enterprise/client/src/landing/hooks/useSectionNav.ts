import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";

/** Smooth-scrolls to a section on the landing page (navigating home first if needed). */
export function useSectionNav() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return useCallback(
    (id: string) => {
      const go = () => {
        const el = document.getElementById(id);
        if (el && id !== "home") el.scrollIntoView({ behavior: "smooth", block: "start" });
        else window.scrollTo({ top: 0, behavior: "smooth" });
      };
      if (pathname !== "/") {
        navigate("/");
        window.setTimeout(go, 450);
      } else go();
    },
    [navigate, pathname],
  );
}
