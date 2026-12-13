import type { PregledResponse, PregledTjedanItem } from "@lexsuite/shared";
import DatumBox from "../DatumBox";

interface ThisWeekCardProps {
  weekLabel: string;
  onSelectPredmet: (id: string) => void;
  data?: PregledResponse;
}

const VRSTA_LABEL: Record<string, string> = {
  rociste: "Rociste",
  sastanak: "Sastanak",
  procesni: "Procesni rok",
  ostalo: "Ostalo",
};
const PRIORITET_COLOR: Record<string, string> = {
  visoki: "var(--red)",
  srednji: "var(--amber)",
  niski: "var(--ink-3)",
};

export const ThisWeekCard = ({
  onSelectPredmet,
  weekLabel,
  data,
}: ThisWeekCardProps) => {
  const getDanLabel = (iso: string): string => {
    const d = new Date(iso + "T00:00:00");
    return d.toLocaleDateString("hr-HR", { weekday: "long" });
  };

  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">Ovaj tjedan</span>
        <span style={{ fontSize: 12, color: "var(--ink-3)" }}>{weekLabel}</span>
      </div>

      <div className="card-body" style={{ padding: 0 }}>
        {!data ? (
          <div
            style={{
              padding: 40,
              textAlign: "center",
              color: "var(--ink-3)",
            }}
          >
            Ucitavanje...
          </div>
        ) : data.tjedan.length === 0 ? (
          <div className="empty" style={{ padding: 40 }}>
            <div className="empty-icon">&#x1F5D3;</div>
            <p>Nema rokova ni zadataka ovaj tjedan.</p>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 80 }}>Datum</th>
                <th style={{ width: 72 }}>Dan</th>
                <th style={{ width: 90 }}>Vrsta</th>
                <th>Naziv</th>
                <th style={{ width: 140 }}>Predmet</th>
              </tr>
            </thead>
            <tbody>
              {data.tjedan.map((stavka: PregledTjedanItem, i: number) => {
                const isRok = stavka.tip === "rok";
                const isZadatak = stavka.tip === "zadatak";
                return (
                  <tr key={i}>
                    <td>
                      <DatumBox iso={stavka.datum} />
                    </td>
                    <td
                      style={{
                        fontSize: 12,
                        color: "var(--ink-3)",
                        textTransform: "capitalize",
                      }}
                    >
                      {getDanLabel(stavka.datum)}
                    </td>
                    <td>
                      {isRok && (
                        <span
                          style={{
                            fontSize: 11,
                            borderRadius: 4,
                            padding: "2px 7px",
                            background:
                              stavka.meta === "procesni"
                                ? "var(--blue-pale)"
                                : "var(--border)",
                            color:
                              stavka.meta === "procesni"
                                ? "var(--blue)"
                                : "var(--ink-2)",
                          }}
                        >
                          {VRSTA_LABEL[stavka.meta] || stavka.meta}
                        </span>
                      )}
                      {isZadatak && (
                        <span
                          style={{
                            fontSize: 11,
                            borderRadius: 4,
                            padding: "2px 7px",
                            background: "var(--amber-pale)",
                            color:
                              PRIORITET_COLOR[stavka.meta] || "var(--ink-2)",
                          }}
                        >
                          Zadatak
                        </span>
                      )}
                    </td>
                    <td style={{ fontWeight: 500, fontSize: 13 }}>
                      {stavka.naziv}
                    </td>
                    <td>
                      <button
                        onClick={() => onSelectPredmet(stavka.predmetId)}
                        style={{
                          background: "none",
                          border: "none",
                          padding: 0,
                          cursor: "pointer",
                          color: "var(--gold)",
                          fontWeight: 500,
                          fontSize: 12,
                          textDecoration: "underline",
                          textUnderlineOffset: 2,
                          fontFamily: "var(--font-body)",
                        }}
                      >
                        {stavka.predmetOznaka}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
