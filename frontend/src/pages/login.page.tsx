import { useState } from "react";
import { LexicLogo } from "../components/icons";
import { RegisterForm, LoginForm } from "../components/forms";

interface LoginPageProps {
  onLogin: () => void;
}

function Logo() {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        marginBottom: 36,
      }}
    >
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: 16,
          background: "#1C1C1E",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 16,
          boxShadow: "0 4px 16px rgba(0,0,0,.15)",
        }}
      >
        <LexicLogo size={34} />
      </div>
      <span
        style={{
          fontFamily: "var(--font-display)",
          fontSize: 26,
          fontWeight: 700,
          color: "#FFFFFF",
          letterSpacing: "-.4px",
        }}
      >
        Lexic
      </span>
      <span
        style={{
          fontSize: 12,
          fontWeight: 500,
          color: "rgba(255,255,255,.6)",
          letterSpacing: "1.4px",
          textTransform: "uppercase",
          marginTop: 2,
        }}
      >
        Legal Suite
      </span>
    </div>
  );
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const [showRegister, setShowRegister] = useState(false);

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundImage: "url('/login-bg.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        position: "relative",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "rgba(0,0,0,.52)",
          backdropFilter: "blur(1px)",
        }}
      />
      <div
        style={{
          width: "100%",
          maxWidth: 400,
          padding: "0 20px",
          position: "relative",
          zIndex: 1,
        }}
      >
        <Logo />
        {showRegister ? (
          <RegisterForm
            onLogin={onLogin}
            onShowLogin={() => setShowRegister(false)}
          />
        ) : (
          <LoginForm
            onLogin={onLogin}
            onShowRegister={() => setShowRegister(true)}
          />
        )}
        <p
          style={{
            textAlign: "center",
            marginTop: 20,
            fontSize: 12,
            color: "rgba(255,255,255,.35)",
          }}
        >
          LexSuite MVP v0.1
        </p>
      </div>
    </div>
  );
}
