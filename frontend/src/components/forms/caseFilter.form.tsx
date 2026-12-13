export interface PredmetFilterFormProps {
  filter: string;
  onFilterChange: (filter: string) => void;
}

export const PredmetFilterForm = ({
  filter,
  onFilterChange,
}: PredmetFilterFormProps) => {
  return (
    <input
      style={{
        border: "1px solid var(--border)",
        borderRadius: 6,
        padding: "7px 12px",
        fontSize: 13,
        width: 300,
      }}
      placeholder="Pretrazi po oznaci, imenu, OIB-u..."
      value={filter}
      onChange={(e) => onFilterChange(e.target.value)}
    />
  );
};
