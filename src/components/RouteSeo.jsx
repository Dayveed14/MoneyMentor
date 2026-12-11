import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { applySeo, routeSeo } from "../lib/seo";

/** Sets each page's default title, description and robots rule when the route changes. */
function RouteSeo() {
  const { pathname } = useLocation();
  useEffect(() => {
    const seo = routeSeo(pathname);
    if (seo) applySeo(seo);
  }, [pathname]);
  return null;
}

export default RouteSeo;
