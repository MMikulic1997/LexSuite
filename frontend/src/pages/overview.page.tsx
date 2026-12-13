import { useState, useEffect } from "react";
import { api } from "../utils/api";
import { StatCard, ThisWeekCard } from "../components/cards";
import type { PregledResponse } from "@lexsuite/shared";

interface OverviewPageProps {
  onSelectPredmet: (id: string) => void;
}

export default function OverviewPage({ onSelectPredmet }: OverviewPageProps) {
  const [data, setData] = useState<PregledResponse | undefined>(undefined);

  useEffect(() => {
    api.getPregled().then(setData);
  }, []);

  const danas = new Date();
  const dow = danas.getDay();
  const diffMon = dow === 0 ? -6 : 1 - dow;
  const pon = new Date(danas);
  pon.setDate(danas.getDate() + diffMon);
  const ned = new Date(pon);
  ned.setDate(pon.getDate() + 6);
  const weekLabel = `${pon.toLocaleDateString("hr-HR", { day: "2-digit", month: "2-digit" })} \u2013 ${ned.toLocaleDateString("hr-HR", { day: "2-digit", month: "2-digit", year: "numeric" })}`;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Pregled</h2>
          <p>Sazetak stanja ureda</p>
        </div>
      </div>

      {/* Stat kartice */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 16,
          marginBottom: 32,
        }}
      >
        <StatCard label="Klijenata ukupno" value={data?.brKlijenata} />
        <StatCard label="Predmeta ukupno" value={data?.brPredmeta} />
        <StatCard label="Aktivnih predmeta" value={data?.brAktivnih} />
        <StatCard
          label="Rokova ovaj tjedan"
          value={data?.brRokovaTjedan}
          sub={weekLabel}
        />
      </div>

      <ThisWeekCard
        weekLabel={weekLabel}
        onSelectPredmet={onSelectPredmet}
        data={data}
      />
    </div>
  );
}
