import { useState } from "react";
import {
  LexicLogo,
  IconCalendar,
  IconCases,
  IconClients,
  IconHome,
  IconSettings,
  IconLock,
  IconLogout,
} from "./icons";

function IconChevronLeft() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 15 15"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M9 11.5L5 7.5l4-4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconChevronRight() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 15 15"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M6 3.5l4 4-4 4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Nav items config

interface NavItem {
  id: string;
  label: string;
  icon: JSX.Element;
  activeIds: string[];
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "pregled",
    label: "Pregled",
    icon: <IconHome />,
    activeIds: ["pregled"],
  },
  {
    id: "svi_predmeti",
    label: "Predmeti",
    icon: <IconCases />,
    activeIds: ["svi_predmeti", "predmet"],
  },
  {
    id: "rokovnik",
    label: "Rokovnik",
    icon: <IconCalendar />,
    activeIds: ["rokovnik"],
  },
  {
    id: "klijenti",
    label: "Klijenti",
    icon: <IconClients />,
    activeIds: ["klijenti", "klijent"],
  },
];

// Sidebar component

interface SidebarProps {
  nav: string;
  onNavigate: (id: string) => void;
  onSettings: () => void;
  onChangePassword: () => void;
  onLogout: () => void;
  isAdmin: boolean;
}

export default function Sidebar({
  nav,
  onNavigate,
  onSettings,
  onChangePassword,
  onLogout,
  isAdmin,
}: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);

  const W_EXPANDED = 220;
  const W_COLLAPSED = 56;
  const width = collapsed ? W_COLLAPSED : W_EXPANDED;
  const minWidth = collapsed ? W_COLLAPSED : W_EXPANDED;

  const isActive = (item: NavItem) => item.activeIds.includes(nav);

  return (
    <aside
      style={{
        width,
        minWidth,
        flexShrink: 0,
        background: "var(--sidebar-bg)",
        display: "flex",
        flexDirection: "column",
        position: "sticky",
        top: 0,
        height: "100vh",
        overflow: "hidden",
        transition:
          "width 0.3s cubic-bezier(0.4,0,0.2,1), min-width 0.3s cubic-bezier(0.4,0,0.2,1)",
        borderRight: "none",
        zIndex: 10,
      }}
    >
      {/* Logo header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: collapsed ? "center" : "space-between",
          padding: collapsed ? "22px 0 18px" : "22px 14px 18px 20px",
          borderBottom: "1px solid rgba(255,255,255,.06)",
          transition: "padding 0.25s cubic-bezier(0.4, 0, 0.2, 1)",
          minHeight: 72,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            cursor: "pointer",
            minWidth: 0,
          }}
          onClick={() => onNavigate("klijenti")}
        >
          <LexicLogo size={32} />
          <div
            style={{
              overflow: "hidden",
              maxWidth: collapsed ? 0 : 140,
              opacity: collapsed ? 0 : 1,
              transition:
                "max-width 0.22s cubic-bezier(0.4,0,0.2,1), opacity 0.15s ease",
              whiteSpace: "nowrap",
            }}
          >
            <span
              style={{
                fontFamily: "var(--font-display)",
                fontSize: 19,
                fontWeight: 700,
                color: "#FFFFFF",
                letterSpacing: "-.3px",
                lineHeight: 1,
                display: "block",
              }}
            >
              Lexic
            </span>
            <span
              style={{
                fontSize: 9,
                fontWeight: 500,
                color: "rgba(255,255,255,.28)",
                letterSpacing: "1.3px",
                textTransform: "uppercase",
                display: "block",
                marginTop: 3,
              }}
            >
              Legal Suite
            </span>
          </div>
        </div>

        {!collapsed && (
          <button
            onClick={() => setCollapsed(true)}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "rgba(255,255,255,.3)",
              padding: "4px 5px",
              borderRadius: 6,
              display: "flex",
              alignItems: "center",
              transition: "color .15s, background .15s",
              flexShrink: 0,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = "rgba(255,255,255,.7)";
              e.currentTarget.style.background = "rgba(255,255,255,.06)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = "rgba(255,255,255,.3)";
              e.currentTarget.style.background = "none";
            }}
            title="Collapse sidebar"
          >
            <IconChevronLeft />
          </button>
        )}
      </div>

      {/* Expand button (visible only when collapsed) */}
      {collapsed && (
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            paddingTop: 8,
            paddingBottom: 2,
          }}
        >
          <button
            onClick={() => setCollapsed(false)}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "rgba(255,255,255,.3)",
              padding: "5px 6px",
              borderRadius: 6,
              display: "flex",
              alignItems: "center",
              transition: "color .15s, background .15s",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = "rgba(255,255,255,.7)";
              e.currentTarget.style.background = "rgba(255,255,255,.06)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = "rgba(255,255,255,.3)";
              e.currentTarget.style.background = "none";
            }}
            title="Expand sidebar"
          >
            <IconChevronRight />
          </button>
        </div>
      )}

      {/* Navigation items */}
      <nav style={{ padding: "10px 0", flex: 1 }}>
        {NAV_ITEMS.map((item) => {
          const active = isActive(item);
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              title={collapsed ? item.label : undefined}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: collapsed ? "center" : "flex-start",
                gap: collapsed ? 0 : 10,
                width: "100%",
                padding: collapsed ? "11px 0" : "10px 20px",
                background: active ? "var(--sidebar-active)" : "none",
                border: "none",
                borderLeft: `2px solid ${active ? "var(--gold-light)" : "transparent"}`,
                cursor: "pointer",
                color: active ? "#FFFFFF" : "rgba(255,255,255,.48)",
                fontFamily: "var(--font-body)",
                fontSize: 13.5,
                fontWeight: active ? 500 : 400,
                textAlign: "left",
                letterSpacing: "-.1px",
                transition: "all .15s",
                whiteSpace: "nowrap",
              }}
              onMouseEnter={(e) => {
                if (!active) {
                  e.currentTarget.style.background = "var(--sidebar-hover)";
                  e.currentTarget.style.color = "rgba(255,255,255,.82)";
                }
              }}
              onMouseLeave={(e) => {
                if (!active) {
                  e.currentTarget.style.background = "none";
                  e.currentTarget.style.color = "rgba(255,255,255,.48)";
                }
              }}
            >
              <span
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 20,
                  flexShrink: 0,
                  color: active ? "var(--gold-light)" : "currentColor",
                  transition: "color .15s",
                }}
              >
                {item.icon}
              </span>
              <span
                style={{
                  overflow: "hidden",
                  maxWidth: collapsed ? 0 : 160,
                  opacity: collapsed ? 0 : 1,
                  transition:
                    "max-width 0.22s cubic-bezier(0.4,0,0.2,1), opacity 0.12s ease",
                  whiteSpace: "nowrap",
                  display: "block",
                }}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div
        style={{
          borderTop: "1px solid rgba(255,255,255,.06)",
          overflow: "hidden",
        }}
      >
        {/* Settings button — admin only */}
        {isAdmin && (
          <button
            onClick={onSettings}
            title={collapsed ? "Postavke" : undefined}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: collapsed ? "center" : "flex-start",
              gap: collapsed ? 0 : 10,
              width: "100%",
              padding: collapsed ? "13px 0" : "12px 20px",
              background: nav === "settings" ? "var(--sidebar-active)" : "none",
              border: "none",
              borderLeft: `2px solid ${nav === "settings" ? "var(--gold-light)" : "transparent"}`,
              cursor: "pointer",
              color: nav === "settings" ? "#FFFFFF" : "rgba(255,255,255,.48)",
              fontFamily: "var(--font-body)",
              fontSize: 13.5,
              fontWeight: nav === "settings" ? 500 : 400,
              textAlign: "left",
              transition: "all .15s",
              whiteSpace: "nowrap",
            }}
            onMouseEnter={(e) => {
              if (nav !== "settings") {
                e.currentTarget.style.background = "var(--sidebar-hover)";
                e.currentTarget.style.color = "rgba(255,255,255,.82)";
              }
            }}
            onMouseLeave={(e) => {
              if (nav !== "settings") {
                e.currentTarget.style.background = "none";
                e.currentTarget.style.color = "rgba(255,255,255,.48)";
              }
            }}
          >
            <span
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 20,
                flexShrink: 0,
                color:
                  nav === "settings" ? "var(--gold-light)" : "currentColor",
                transition: "color .15s",
              }}
            >
              <IconSettings />
            </span>
            <span
              style={{
                overflow: "hidden",
                maxWidth: collapsed ? 0 : 160,
                opacity: collapsed ? 0 : 1,
                transition:
                  "max-width 0.22s cubic-bezier(0.4,0,0.2,1), opacity 0.12s ease",
                whiteSpace: "nowrap",
                display: "block",
              }}
            >
              Postavke
            </span>
          </button>
        )}

        {/* Promjena lozinke */}
        <button
          onClick={onChangePassword}
          title={collapsed ? "Promijeni lozinku" : undefined}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: collapsed ? "center" : "flex-start",
            gap: collapsed ? 0 : 10,
            width: "100%",
            padding: collapsed ? "13px 0" : "12px 20px",
            background:
              nav === "change_password" ? "var(--sidebar-active)" : "none",
            border: "none",
            borderLeft: `2px solid ${nav === "change_password" ? "var(--gold-light)" : "transparent"}`,
            cursor: "pointer",
            color:
              nav === "change_password" ? "#FFFFFF" : "rgba(255,255,255,.48)",
            fontFamily: "var(--font-body)",
            fontSize: 13.5,
            fontWeight: nav === "change_password" ? 500 : 400,
            textAlign: "left",
            transition: "all .15s",
            whiteSpace: "nowrap",
          }}
          onMouseEnter={(e) => {
            if (nav !== "change_password") {
              e.currentTarget.style.background = "var(--sidebar-hover)";
              e.currentTarget.style.color = "rgba(255,255,255,.82)";
            }
          }}
          onMouseLeave={(e) => {
            if (nav !== "change_password") {
              e.currentTarget.style.background = "none";
              e.currentTarget.style.color = "rgba(255,255,255,.48)";
            }
          }}
        >
          <span
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 20,
              flexShrink: 0,
              color:
                nav === "change_password"
                  ? "var(--gold-light)"
                  : "currentColor",
              transition: "color .15s",
            }}
          >
            <IconLock />
          </span>
          <span
            style={{
              overflow: "hidden",
              maxWidth: collapsed ? 0 : 160,
              opacity: collapsed ? 0 : 1,
              transition:
                "max-width 0.22s cubic-bezier(0.4,0,0.2,1), opacity 0.12s ease",
              whiteSpace: "nowrap",
              display: "block",
            }}
          >
            Promijeni lozinku
          </span>
        </button>

        {/* Odjava */}
        <button
          onClick={onLogout}
          title={collapsed ? "Odjava" : undefined}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: collapsed ? "center" : "flex-start",
            gap: collapsed ? 0 : 10,
            width: "100%",
            padding: collapsed ? "13px 0" : "12px 20px",
            background: "none",
            border: "none",
            borderLeft: "2px solid transparent",
            cursor: "pointer",
            color: "rgba(255,255,255,.48)",
            fontFamily: "var(--font-body)",
            fontSize: 13.5,
            fontWeight: 400,
            textAlign: "left",
            transition: "all .15s",
            whiteSpace: "nowrap",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "rgba(185,28,28,.12)";
            e.currentTarget.style.color = "#FCA5A5";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "none";
            e.currentTarget.style.color = "rgba(255,255,255,.48)";
          }}
        >
          <span
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 20,
              flexShrink: 0,
            }}
          >
            <IconLogout />
          </span>
          <span
            style={{
              overflow: "hidden",
              maxWidth: collapsed ? 0 : 160,
              opacity: collapsed ? 0 : 1,
              transition:
                "max-width 0.22s cubic-bezier(0.4,0,0.2,1), opacity 0.12s ease",
              whiteSpace: "nowrap",
              display: "block",
            }}
          >
            Odjava
          </span>
        </button>

        {/* Version / logo */}
        <div
          style={{
            padding: collapsed ? "10px 0" : "10px 20px",
            transition: "padding 0.25s cubic-bezier(0.4,0,0.2,1)",
          }}
        >
          <div
            style={{
              overflow: "hidden",
              maxWidth: collapsed ? 0 : 200,
              opacity: collapsed ? 0 : 1,
              transition:
                "max-width 0.22s cubic-bezier(0.4,0,0.2,1), opacity 0.12s ease",
              whiteSpace: "nowrap",
            }}
          >
            <span
              style={{
                fontSize: 10,
                fontWeight: 500,
                color: "rgba(255,255,255,.18)",
                letterSpacing: ".3px",
              }}
            >
              LexSuite MVP v0.1
            </span>
          </div>
          {collapsed && (
            <div style={{ display: "flex", justifyContent: "center" }}>
              <LexicLogo
                size={20}
                scaleColor="rgba(196,154,42,0.4)"
                pillarColor="rgba(255,255,255,0.15)"
              />
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
