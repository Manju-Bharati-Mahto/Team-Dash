import { AppShell } from "./components/AppShell";
import { PageScaffold } from "./components/PageScaffold";
import { SurfaceCard } from "./components/SurfaceCard";
import { AuthProvider, useAuth } from "./auth/AuthContext";
import { CreateTripPage } from "./pages/CreateTripPage";
import { DashboardPage } from "./pages/DashboardPage";
import { LoginPage } from "./pages/LoginPage";
import { MyTripsPage } from "./pages/MyTripsPage";
import { RegisterPage } from "./pages/RegisterPage";
import { useEffect, useState } from "react";
import "./styles/phase2.css";

const publicRoutes = ["/login", "/register"] as const;
const privateRoutes = ["/dashboard", "/trips/new", "/trips"] as const;

type AppPath = (typeof publicRoutes)[number] | (typeof privateRoutes)[number];

function currentPath() {
  return window.location.pathname;
}

function navigate(path: AppPath) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

function Phase2Placeholder({ route }: { route: AppPath }) {
  const page =
    route === "/trips/new"
      ? {
          eyebrow: "Create trip",
          title: "Plan a new trip",
          description: "The create-trip page will save destination and date details in the next slice.",
          action: "Create trip"
        }
      : route === "/trips"
        ? {
            eyebrow: "My trips",
            title: "My trips",
            description: "Your owned trip list will appear here with view, edit, and delete actions.",
            action: "Plan a new trip"
          }
        : {
            eyebrow: "Dashboard",
            title: "Welcome back to Traveloop",
            description: "Your recent trips and recommended destinations will appear here.",
            action: "Plan a trip"
          };

  return (
    <PageScaffold
      eyebrow={page.eyebrow}
      title={page.title}
      description={page.description}
      toolbar={<button type="button">{page.action}</button>}
    >
      <SurfaceCard className="route-card">
        <p className="route-phase">Phase 2</p>
        <h2>{page.title}</h2>
        <p>{route}</p>
      </SurfaceCard>
    </PageScaffold>
  );
}

function AppRoutes() {
  const { loading, logout, user } = useAuth();
  const [path, setPath] = useState(currentPath);

  useEffect(() => {
    const handlePopState = () => setPath(currentPath());
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const route = [...publicRoutes, ...privateRoutes].includes(path as AppPath)
    ? (path as AppPath)
    : user
      ? "/dashboard"
      : "/login";

  if (loading) {
    return (
      <main className="auth-loading" aria-live="polite">
        <span>Traveloop</span>
        <p>Preparing your trip workspace...</p>
      </main>
    );
  }

  if (!user) {
    if (route === "/register") {
      return <RegisterPage onNavigate={navigate} />;
    }

    return <LoginPage onNavigate={navigate} />;
  }

  if (route === "/login" || route === "/register") {
    navigate("/dashboard");
    return null;
  }

  return (
    <AppShell
      activePath={route}
      user={user}
      onLogout={() => {
        void logout().then(() => navigate("/login"));
      }}
    >
      {route === "/dashboard" ? (
        <DashboardPage user={user} onNavigate={navigate} />
      ) : route === "/trips/new" ? (
        <CreateTripPage onNavigate={navigate} />
      ) : route === "/trips" ? (
        <MyTripsPage onNavigate={navigate} />
      ) : (
        <Phase2Placeholder route={route} />
      )}
    </AppShell>
  );
}

export function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
