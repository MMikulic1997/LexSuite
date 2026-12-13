export interface ScheduleBookFilterFormProps {
  period: string;
  macroTip: string;
  onPeriodChange: (period: string) => void;
  onMacroTipChange: (macroTip: string) => void;
}

const MACRO_OPTIONS = [
  { id: "svi", label: "Sve vrste" },
  { id: "rociste_sastanak", label: "Rocista i sastanci" },
  { id: "rokovi", label: "Ostali rokovi" },
];

export const ScheduleBookFilterForm = ({
  period,
  macroTip,
  onPeriodChange,
  onMacroTipChange,
}: ScheduleBookFilterFormProps) => {
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", flex: 1 }}>
      <select
        value={period}
        onChange={(e) => onPeriodChange(e.target.value)}
        style={{ fontSize: 13 }}
      >
        <option value="svi">Svi rokovi</option>
        <option value="tjedan">Sljedeci tjedan</option>
        <option value="dvaTjedna">Sljedeca dva tjedna</option>
        <option value="mjesec">Ovaj mjesec</option>
      </select>
      <div style={{ display: "flex", gap: 6 }}>
        {MACRO_OPTIONS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => onMacroTipChange(id)}
            style={{
              padding: "6px 12px",
              fontSize: 12.5,
              borderRadius: 6,
              border: "1px solid",
              cursor: "pointer",
              fontFamily: "var(--font-body)",
              transition: "all .12s",
              borderColor: macroTip === id ? "var(--gold)" : "var(--border)",
              background:
                macroTip === id ? "var(--gold-pale)" : "var(--surface)",
              color: macroTip === id ? "var(--gold)" : "var(--ink-2)",
              fontWeight: macroTip === id ? 600 : 400,
            }}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
};
