import { LexicLogo } from "../components/icons";
import { ChangePasswordForm } from "../components/forms";

interface ChangePasswordPageProps {
  onBack: () => void;
}

export default function ChangePasswordPage({
  onBack,
}: ChangePasswordPageProps) {
  return (
    <div
      style={{
        minHeight: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--surface-2)",
        padding: "40px 20px",
      }}
    >
      <div style={{ width: "100%", maxWidth: 400 }}>
        {/* Logo */}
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
              color: "var(--ink)",
              letterSpacing: "-.4px",
            }}
          >
            Lexic
          </span>
          <span
            style={{
              fontSize: 12,
              fontWeight: 500,
              color: "var(--ink-3)",
              letterSpacing: "1.4px",
              textTransform: "uppercase",
              marginTop: 2,
            }}
          >
            Legal Suite
          </span>
        </div>

        <ChangePasswordForm onSuccess={onBack} onCancel={onBack} />

        <p
          style={{
            textAlign: "center",
            marginTop: 20,
            fontSize: 12,
            color: "var(--ink-4)",
          }}
        >
          LexSuite MVP v0.1
        </p>
      </div>
    </div>
  );
}
