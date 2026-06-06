import { Bell, Compass, LogOut, UserCircle } from "lucide-react";
import type { ReactNode } from "react";
import { traveloopRoutes } from "../routes/routeInventory";
import type { CurrentUser } from "../auth/AuthContext";

type AppShellProps = {
  children: ReactNode;
  activePath: string;
  user: CurrentUser;
  onLogout: () => void;
};

export function AppShell({ activePath, children, onLogout, user }: AppShellProps) {
  const hrefSearch = "/search";
  const searchPath = hrefSearch;
  const navRoutes = traveloopRoutes.filter((route) => ["/dashboard", "/trips", searchPath].includes(route.path));
  const activeNavPath = activePath === searchPath ? searchPath : activePath.startsWith("/trips") ? "/trips" : "/dashboard";

  return (
    <div className="app-shell">
      <header className="app-header">
        <a className="wordmark" href="/dashboard" aria-label="Traveloop dashboard">
          <Compass aria-hidden="true" size={22} />
          <span>Traveloop</span>
        </a>
        <nav className="top-nav" aria-label="Traveloop routes">
          {navRoutes.map((route) => (
            <a
              key={route.id}
              href={route.path}
              aria-current={activeNavPath === route.path ? "page" : undefined}
            >
              {route.label}
            </a>
          ))}
        </nav>
        <div className="header-actions">
          <button className="icon-button" type="button" aria-label="Notifications">
            <Bell aria-hidden="true" size={20} />
          </button>
          <button className="icon-button" type="button" aria-label={`Profile for ${user.displayName}`}>
            <UserCircle aria-hidden="true" size={20} />
          </button>
          <button className="icon-button" type="button" onClick={onLogout} aria-label="Log out">
            <LogOut aria-hidden="true" size={20} />
          </button>
        </div>
      </header>
      {children}
    </div>
  );
}
