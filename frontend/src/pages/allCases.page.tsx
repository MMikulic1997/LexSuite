import { useState, useEffect } from "react";
import { api } from "../utils/api";
import { CasesTable } from "../components/tables";
import { PredmetFilterForm } from "../components/forms";
import type { Predmet } from "@lexsuite/shared";

interface AllCasesPageProps {
  onSelectPredmet: (id: string) => void;
  onSelectKlijent: (id: string) => void;
}

export default function AllCasesPage({
  onSelectPredmet,
  onSelectKlijent,
}: AllCasesPageProps) {
  const [predmeti, setPredmeti] = useState<Predmet[]>([]);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    api.getPredmeti().then(setPredmeti);
  }, []);

  const q = filter.trim().toLowerCase();
  const filtered = !q
    ? predmeti
    : predmeti.filter(
        (p) =>
          p.oznaka.toLowerCase().includes(q) ||
          (p.nazivPredmeta && p.nazivPredmeta.toLowerCase().includes(q)) ||
          (p.stranka?.ime && p.stranka.ime.toLowerCase().includes(q)) ||
          (p.protustranka?.ime &&
            p.protustranka.ime.toLowerCase().includes(q)) ||
          (p.stranka?.oib && p.stranka.oib.includes(q)) ||
          (p.protustranka?.oib && p.protustranka.oib.includes(q)) ||
          (p.klijent?.naziv && p.klijent.naziv.toLowerCase().includes(q)) ||
          (p.sud && p.sud.toLowerCase().includes(q)) ||
          (p.poslovniBroj && p.poslovniBroj.toLowerCase().includes(q)),
      );

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Svi predmeti</h2>
          <p>Svi predmeti ureda - {predmeti.length} ukupno</p>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <PredmetFilterForm filter={filter} onFilterChange={setFilter} />
          {q && (
            <span style={{ fontSize: 13, color: "var(--ink-3)" }}>
              {filtered.length}{" "}
              {filtered.length === 1 ? "rezultat" : "rezultata"}
            </span>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">&#x2696;&#xFE0F;</div>
            <p>
              {q
                ? "Nema predmeta koji odgovaraju pretrazi."
                : "Nema predmeta u sustavu."}
            </p>
          </div>
        ) : (
          <CasesTable
            predmeti={filtered}
            onSelectPredmet={onSelectPredmet}
            onSelectKlijent={onSelectKlijent}
          />
        )}
      </div>
    </div>
  );
}
