import { AppShell } from "./components/AppShell";
import { PageScaffold } from "./components/PageScaffold";
import { SurfaceCard } from "./components/SurfaceCard";
import { AuthProvider, useAuth } from "./auth/AuthContext";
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

function LoginPage() {
  return (
    <main className="auth-placeholder">
      <h1>Log in to Traveloop</h1>
      <p>Secure email and password access is ready for the visual login form.</p>
      <a href="/register">Create an account</a>
    </main>
  );
}

function RegisterPage() {
  return (
    <main className="auth-placeholder">
      <h1>Create your Traveloop profile</h1>
      <p>Registration will collect profile details supported by the Traveloop schema.</p>
      <a href="/login">Back to login</a>
    </main>
  );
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
      return <RegisterPage />;
    }

    return <LoginPage />;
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
      <Phase2Placeholder route={route} />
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
