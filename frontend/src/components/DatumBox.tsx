import type { CSSProperties } from "react";

export const MJESECI = ["sij", "velj", "ozu", "tra", "svi", "lip", "srp", "kol", "ruj", "lis", "stu", "pro"];

interface DatumBoxProps {
  iso: string;
  style?: CSSProperties;
}

export default function DatumBox({ iso, style }: DatumBoxProps) {
  const d = new Date(iso);
  const prosao = d < new Date();
  return (
    <div className={`rok-datum${prosao ? " rok-prosao" : ""}`} style={style}>
      <div className="dan">{d.getDate()}</div>
      <div className="mj">{MJESECI[d.getMonth()]} '{String(d.getFullYear()).slice(-2)}</div>
    </div>
  );
}
