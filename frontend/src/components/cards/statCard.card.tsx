interface StatCardProps {
  label: string;
  value?: number | null;
  sub?: string | null;
}

export const StatCard = ({ label, value, sub }: StatCardProps) => {
  return (
    <div
      style={{
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius)",
        padding: "24px 28px",
        boxShadow: "var(--shadow-sm)",
      }}
    >
      <div
        style={{
          fontSize: 32,
          fontWeight: 700,
          color: "var(--ink)",
          lineHeight: 1,
          fontFamily: "var(--font-display)",
          letterSpacing: "-.5px",
        }}
      >
        {value ?? "\u2014"}
      </div>
      <div
        style={{
          fontSize: 13,
          color: "var(--ink-3)",
          marginTop: 8,
          fontWeight: 500,
        }}
      >
        {label}
      </div>
      {sub != null && (
        <div style={{ fontSize: 11, color: "var(--ink-4)", marginTop: 4 }}>
          {sub}
        </div>
      )}
    </div>
  );
};
