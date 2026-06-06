import { AppShell } from "./components/AppShell";
import { AuthProvider, useAuth } from "./auth/AuthContext";
import { CreateTripPage } from "./pages/CreateTripPage";
import { DashboardPage } from "./pages/DashboardPage";
import { LoginPage } from "./pages/LoginPage";
import { ItineraryBuilderPage } from "./pages/ItineraryBuilderPage";
import { ItineraryViewPage } from "./pages/ItineraryViewPage";
import { MyTripsPage } from "./pages/MyTripsPage";
import { RegisterPage } from "./pages/RegisterPage";
import { SearchPage } from "./pages/SearchPage";
import { useEffect, useState } from "react";
import "./styles/phase2.css";

const publicRoutes = ["/login", "/register"] as const;
const privateRoutes = ["/dashboard", "/trips/new", "/trips", "/search"] as const;

type AppPath = (typeof publicRoutes)[number] | (typeof privateRoutes)[number];

function currentPath() {
  return window.location.pathname;
}

function navigate(path: string) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

function AppRoutes() {
  const { loading, logout, user } = useAuth();
  const [path, setPath] = useState(currentPath);

  useEffect(() => {
    const handlePopState = () => setPath(currentPath());
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const builderMatch = path.match(/^\/trips\/([^/]+)\/build$/);
  const itineraryMatch = path.match(/^\/trips\/([^/]+)\/itinerary$/);
  const route = builderMatch || itineraryMatch
    ? path
    : [...publicRoutes, ...privateRoutes].includes(path as AppPath)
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
      {builderMatch ? (
        <ItineraryBuilderPage tripId={builderMatch[1]} onNavigate={navigate} />
      ) : itineraryMatch ? (
        <ItineraryViewPage tripId={itineraryMatch[1]} onNavigate={navigate} />
      ) : route === "/dashboard" ? (
        <DashboardPage user={user} onNavigate={navigate} />
      ) : route === "/trips/new" ? (
        <CreateTripPage onNavigate={navigate} />
      ) : route === "/trips" ? (
        <MyTripsPage onNavigate={navigate} />
      ) : route === "/search" ? (
        <SearchPage onNavigate={navigate} />
      ) : null}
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
