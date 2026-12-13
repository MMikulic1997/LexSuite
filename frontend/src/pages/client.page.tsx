import { useState, useEffect } from "react";
import { api } from "../utils/api";
import { CaseModal, ClientModal } from "../components/modals";
import { ClientCasesTable } from "../components/tables";
import type { Klijent, Predmet } from "@lexsuite/shared";

const TIP_LABEL: Record<string, string> = {
  fizicka: "Fizicka osoba",
  pravna: "Pravna osoba",
};

interface KlijentPageProps {
  klijentId: string;
  onBack: () => void;
  onSelectCase: (id: string) => void;
}

export default function KlijentPage({
  klijentId,
  onBack,
  onSelectCase,
}: KlijentPageProps) {
  const [klijent, setKlijent] = useState<Klijent | null>(null);
  const [cases, setCases] = useState<Predmet[]>([]);
  const [editModal, setEditModal] = useState(false);
  const [caseModal, setCaseModal] = useState(false);

  const load = async () => {
    const [k, p] = await Promise.all([
      api.getKlijent(klijentId),
      api.getPredmetiByKlijent(klijentId),
    ]);
    setKlijent(k);
    setCases(p);
  };

  useEffect(() => {
    load();
  }, [klijentId]);

  const handleUpdate = async (data: any) => {
    await api.updateKlijent(klijentId, data);
    setKlijent(await api.getKlijent(klijentId));
  };

  const handleDelete = async () => {
    if (!window.confirm("Obrisati klijenta? Ova radnja je trajna.")) return;
    await api.deleteKlijent(klijentId);
    onBack();
  };

  const handleCreateCase = async (data: any) => {
    const p = await api.createPredmet(data);
    onSelectCase(p.id);
  };

  if (!klijent)
    return (
      <div style={{ padding: 40, color: "var(--ink-3)", fontSize: 14 }}>
        Ucitavam...
      </div>
    );

  return (
    <div>
      <div className="page-header">
        <div>
          <button
            onClick={onBack}
            style={{
              background: "none",
              border: "none",
              color: "var(--ink-3)",
              cursor: "pointer",
              fontSize: 13,
              marginBottom: 10,
              padding: 0,
              display: "flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            &larr; Klijenti
          </button>
          <h2 style={{ marginBottom: 6 }}>{klijent.naziv}</h2>
          <span
            style={{
              fontSize: 12,
              background: "var(--border)",
              borderRadius: 4,
              padding: "2px 8px",
            }}
          >
            {TIP_LABEL[klijent.tip] || klijent.tip}
          </span>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn btn-ghost" onClick={() => setEditModal(true)}>
            Uredi
          </button>
          <button className="btn btn-danger" onClick={handleDelete}>
            Obrisi klijenta
          </button>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "300px 1fr",
          gap: 20,
          alignItems: "flex-start",
        }}
      >
        {/* Osnovni podaci */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Osnovni podaci</span>
          </div>
          <div className="card-body">
            {(
              [
                ["OIB", klijent.oib, true],
                ["Email", klijent.email, false],
                ["Telefon", klijent.telefon, false],
                ["Adresa", klijent.adresa, false],
              ] as [string, string, boolean][]
            ).map(([label, value, mono]) =>
              value ? (
                <div key={label} style={{ marginBottom: 12 }}>
                  <div
                    style={{
                      fontSize: 11,
                      textTransform: "uppercase",
                      letterSpacing: ".5px",
                      color: "var(--ink-3)",
                      marginBottom: 2,
                    }}
                  >
                    {label}
                  </div>
                  <div
                    style={{
                      fontSize: 14,
                      fontFamily: mono ? "monospace" : undefined,
                    }}
                  >
                    {value}
                  </div>
                </div>
              ) : null,
            )}
            {klijent.biljeske && (
              <div
                style={{
                  marginTop: 16,
                  paddingTop: 16,
                  borderTop: "1px solid var(--border)",
                }}
              >
                <div
                  style={{
                    fontSize: 11,
                    textTransform: "uppercase",
                    letterSpacing: ".5px",
                    color: "var(--ink-3)",
                    marginBottom: 6,
                  }}
                >
                  Biljeske
                </div>
                <p
                  style={{
                    fontSize: 13,
                    lineHeight: 1.6,
                    color: "var(--ink-2)",
                    margin: 0,
                  }}
                >
                  {klijent.biljeske}
                </p>
              </div>
            )}
            {!klijent.oib &&
              !klijent.email &&
              !klijent.telefon &&
              !klijent.adresa &&
              !klijent.biljeske && (
                <p style={{ color: "var(--ink-3)", fontSize: 13, margin: 0 }}>
                  Nema dodatnih podataka.
                </p>
              )}
          </div>
        </div>

        {/* Predmeti klijenta */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Predmeti klijenta</span>
            <button
              className="btn btn-primary"
              onClick={() => setCaseModal(true)}
            >
              + Novi predmet
            </button>
          </div>
          {cases.length === 0 ? (
            <div className="empty">
              <div className="empty-icon">&#x2696;&#xFE0F;</div>
              <p>Klijent nema predmeta. Dodajte prvi.</p>
            </div>
          ) : (
            <ClientCasesTable cases={cases} onSelectCase={onSelectCase} />
          )}
        </div>
      </div>

      {editModal && (
        <ClientModal
          initialData={klijent as any}
          onSave={handleUpdate}
          onClose={() => setEditModal(false)}
        />
      )}
      {caseModal && (
        <CaseModal
          initialData={{
            klijent: { id: klijent.id, naziv: klijent.naziv, oib: klijent.oib },
          }}
          onSave={handleCreateCase}
          onClose={() => setCaseModal(false)}
        />
      )}
    </div>
  );
}
