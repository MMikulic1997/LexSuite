import { useState } from "react";
import { SunIcon, MoonIcon } from "./components/icons";
import { useThemeContext } from "./context/themeContext";
import Sidebar from "./components/Sidebar";
import CasesPage from "./pages/cases.page";
import AllCasesPage from "./pages/allCases.page";
import ScheduleBookPage from "./pages/scheduleBook.page";
import ClientsPage from "./pages/clients.page";
import ClientPage from "./pages/client.page";
import SettingsPage from "./pages/settings.page";
import OverviewPage from "./pages/overview.page";
import LoginPage from "./pages/login.page";
import ChangePasswordPage from "./pages/changePassword.page";

function parseJwtPayload(token: string): Record<string, any> | null {
  try {
    return JSON.parse(atob(token.split(".")[1]));
  } catch {
    return null;
  }
}

export default function App() {
  const [loggedIn, setLoggedIn] = useState(
    () => !!localStorage.getItem("lexsuite_token"),
  );
  const isAdmin = (() => {
    const token = localStorage.getItem("lexsuite_token");
    return token ? parseJwtPayload(token)?.role === "admin" : false;
  })();
  const [nav, setNav] = useState("pregled");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const { dark, toggleDark } = useThemeContext();

  const handleLogin = () => setLoggedIn(true);

  const handleLogout = () => {
    localStorage.removeItem("lexsuite_token");
    setLoggedIn(false);
    setNav("pregled");
    setSelectedId(null);
    setSelectedClientId(null);
  };

  if (!loggedIn) return <LoginPage onLogin={handleLogin} />;

  const handleSelectCase = (id: string) => {
    setSelectedId(id);
    setNav("predmet");
  };

  const handleBackFromCases = () => {
    setSelectedId(null);
    setNav("predmeti");
  };

  const handleSelectClient = (id: string) => {
    setSelectedClientId(id);
    setNav("klijent");
  };

  const handleBackFromClient = () => {
    setSelectedClientId(null);
    setNav("klijenti");
  };

  const handleSelectCaseFromClient = (id: string) => {
    setSelectedId(id);
    setNav("predmet");
  };

  const handleSettings = () => setNav("settings");
  const handleChangePassword = () => setNav("change_password");

  const navigate = (id: string) => {
    if (id === "klijenti") {
      handleBackFromClient();
    } else {
      setNav(id);
    }
  };

  return (
    <div className="layout">
      <Sidebar
        nav={nav}
        onNavigate={navigate}
        onSettings={handleSettings}
        onChangePassword={handleChangePassword}
        onLogout={handleLogout}
        isAdmin={isAdmin}
      />

      <main className="main">
        <div className="topbar">
          <span className="topbar-firm">O.D. Mikulic Nikolic</span>
          <div className="topbar-actions">
            {/* Notifikacije */}
            <div style={{ position: "relative", display: "flex" }}>
              <button className="topbar-icon-btn" title="Notifikacije">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 18 18"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M9 2a5.5 5.5 0 0 0-5.5 5.5c0 2.5-.8 3.8-1.5 4.5h14c-.7-.7-1.5-2-1.5-4.5A5.5 5.5 0 0 0 9 2z"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M7.5 14.5a1.5 1.5 0 0 0 3 0"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
              <span
                style={{
                  position: "absolute",
                  top: 2,
                  right: 2,
                  minWidth: 15,
                  height: 15,
                  borderRadius: 8,
                  background: "var(--red)",
                  color: "#fff",
                  fontSize: 9,
                  fontWeight: 700,
                  lineHeight: "15px",
                  textAlign: "center",
                  padding: "0 3px",
                  pointerEvents: "none",
                  border: "1.5px solid var(--surface)",
                }}
              >
                3
              </span>
            </div>

            {/* Poruke */}
            <div style={{ position: "relative", display: "flex" }}>
              <button className="topbar-icon-btn" title="Poruke">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 18 18"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M2 3.5A1.5 1.5 0 0 1 3.5 2h11A1.5 1.5 0 0 1 16 3.5v8A1.5 1.5 0 0 1 14.5 13H6l-4 3V3.5z"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <span
                style={{
                  position: "absolute",
                  top: 2,
                  right: 2,
                  minWidth: 15,
                  height: 15,
                  borderRadius: 8,
                  background: "var(--blue)",
                  color: "#fff",
                  fontSize: 9,
                  fontWeight: 700,
                  lineHeight: "15px",
                  textAlign: "center",
                  padding: "0 3px",
                  pointerEvents: "none",
                  border: "1.5px solid var(--surface)",
                }}
              >
                1
              </span>
            </div>

            <button
              className="dark-toggle"
              onClick={toggleDark}
              title={dark ? "Switch to light mode" : "Switch to dark mode"}
            >
              {dark ? <SunIcon /> : <MoonIcon />}
            </button>
            <div
              title="O.D. Mikulic Nikolic"
              style={{
                width: 32,
                height: 32,
                borderRadius: "50%",
                background: "#1C1C1E",
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: ".5px",
                flexShrink: 0,
                userSelect: "none",
              }}
            >
              MN
            </div>
          </div>
        </div>

        <div className="page-content">
          {nav === "pregled" ? (
            <OverviewPage onSelectPredmet={handleSelectCase} />
          ) : nav === "predmet" && selectedId ? (
            <CasesPage
              predmetId={selectedId}
              onBack={handleBackFromCases}
              onSelectKlijent={handleSelectClient}
            />
          ) : nav === "klijent" && selectedClientId ? (
            <ClientPage
              klijentId={selectedClientId}
              onBack={handleBackFromClient}
              onSelectCase={handleSelectCaseFromClient}
            />
          ) : nav === "klijenti" ? (
            <ClientsPage
              onSelect={handleSelectClient}
              onSelectPredmet={handleSelectCase}
            />
          ) : nav === "rokovnik" ? (
            <ScheduleBookPage onSelectCase={handleSelectCase} />
          ) : nav === "svi_predmeti" ? (
            <AllCasesPage
              onSelectPredmet={handleSelectCase}
              onSelectKlijent={handleSelectClient}
            />
          ) : nav === "settings" ? (
            <SettingsPage />
          ) : nav === "change_password" ? (
            <ChangePasswordPage onBack={() => setNav("pregled")} />
          ) : (
            <OverviewPage onSelectPredmet={handleSelectCase} />
          )}
        </div>
      </main>
    </div>
  );
}
