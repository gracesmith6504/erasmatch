import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

/** Scroll to the top when moving to a new page, but keep the position on Back/Forward. */
export default function ScrollToTop() {
  const { pathname } = useLocation();
  const navType = useNavigationType();
  useEffect(() => {
    if (navType !== "POP") window.scrollTo(0, 0);
  }, [pathname, navType]);
  return null;
}
