import { createContext, useCallback, useContext, useEffect, useState } from "react";

export const ROUTES = [
  { id: "todo", label: "Todo", path: "/todo" },
  { id: "calendar", label: "Calendar", path: "/calendar" },
  { id: "streak", label: "Streak", path: "/streak" },
];

const DEFAULT_PATH = "/todo";

function normalizePath(rawPath) {
  const clean = (rawPath || "/").replace(/\/+$/, "") || "/";
  const match = ROUTES.find((r) => r.path === clean);
  return match ? match.path : DEFAULT_PATH;
}

const RouterContext = createContext(null);

export function RouterProvider({ children }) {
  const [pathname, setPathname] = useState(() => normalizePath(window.location.pathname));

  useEffect(() => {
    const initial = normalizePath(window.location.pathname);
    if (window.location.pathname !== initial) {
      window.history.replaceState(null, "", initial);
    }
    setPathname(initial);

    const handlePopState = () => {
      const next = normalizePath(window.location.pathname);
      if (window.location.pathname !== next) {
        window.history.replaceState(null, "", next);
      }
      setPathname(next);
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const navigate = useCallback(
    (to, { replace = false } = {}) => {
      const next = normalizePath(to);
      if (next === pathname && window.location.pathname === next) return;
      if (replace) {
        window.history.replaceState(null, "", next);
      } else {
        window.history.pushState(null, "", next);
      }
      setPathname(next);
    },
    [pathname]
  );

  const activeRoute = ROUTES.find((r) => r.path === pathname) || ROUTES[0];

  useEffect(() => {
    document.title = `${activeRoute.label} · Task`;
  }, [activeRoute.label]);

  return (
    <RouterContext.Provider value={{ pathname, tab: activeRoute.id, navigate }}>
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter() {
  return useContext(RouterContext);
}

export function RouteLink({ to, className = "", onClick, children, ...rest }) {
  const { navigate } = useRouter();

  const handleClick = (e) => {
    onClick?.(e);
    if (e.defaultPrevented) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to);
  };

  return (
    <a href={to} className={className} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}
