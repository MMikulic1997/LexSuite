export interface KlijentFilterFormProps {
  filter: string;
  onFilterChange: (filter: string) => void;
}

export const KlijentFilterForm = ({
  filter,
  onFilterChange,
}: KlijentFilterFormProps) => {
  return (
    <input
      style={{
        border: "1px solid var(--border)",
        borderRadius: 6,
        padding: "7px 12px",
        fontSize: 13,
        width: 240,
      }}
      placeholder="Pretrazi po imenu ili OIB-u..."
      value={filter}
      onChange={(e) => onFilterChange(e.target.value)}
    />
  );
};
