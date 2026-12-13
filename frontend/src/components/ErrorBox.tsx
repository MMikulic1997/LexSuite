interface ErrorBoxProps {
  msg: string;
}

export const ErrorBox = ({ msg }: ErrorBoxProps) => {
  if (!msg) return null;
  return (
    <div
      style={{
        background: "var(--red-pale)",
        border: "1px solid #FECACA",
        borderRadius: 6,
        padding: "10px 14px",
        marginBottom: 20,
        fontSize: 13,
        color: "var(--red)",
      }}
    >
      {msg}
    </div>
  );
};
