import { useState, useEffect, useMemo } from "react";
import { api } from "../utils/api";
import { apiFetch } from "../api";
import { getStrankeOrder } from "../utils/strankeUtils";
import { ScheduleBookFilterForm } from "../components/forms";
import {
  ScheduleBookTable,
  VRSTA_LABEL,
  rokPredmetView,
} from "../components/tables";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { Rok, OfficeMember } from "@lexsuite/shared";

const ROCISTE_VRSTE = ["rociste", "sastanak", "ostalo"];

// jsPDF built-in fonts only support Latin-1
function t(s: string | null | undefined): string {
  return String(s ?? "")
    .replace(/[cc]/g, "c")
    .replace(/[CC]/g, "C")
    .replace(/s/g, "s")
    .replace(/S/g, "S")
    .replace(/z/g, "z")
    .replace(/Z/g, "Z")
    .replace(/d/g, "d")
    .replace(/D/g, "D");
}

function periodFilter(rokovi: Rok[], period: string): Rok[] {
  const danas = new Date();
  danas.setHours(0, 0, 0, 0);
  if (period === "svi") return rokovi;
  return rokovi.filter((r) => {
    const d = new Date(r.datum);
    d.setHours(0, 0, 0, 0);
    if (d < danas) return false;
    const diff = (d.getTime() - danas.getTime()) / (1000 * 60 * 60 * 24);
    if (period === "tjedan") return diff <= 7;
    if (period === "dvaTjedna") return diff <= 14;
    if (period === "mjesec")
      return (
        d.getMonth() === danas.getMonth() &&
        d.getFullYear() === danas.getFullYear()
      );
    return true;
  });
}

interface ScheduleBookPageProps {
  onSelectCase: (id: string) => void;
}

export default function ScheduleBookPage({
  onSelectCase,
}: ScheduleBookPageProps) {
  const [svi, setSvi] = useState<Rok[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState("svi");
  const [macroTip, setMacroTip] = useState("svi");
  const [members, setMembers] = useState<OfficeMember[]>([]);

  useEffect(() => {
    api.getRokovi().then((data) => {
      setSvi(data);
      setLoading(false);
    });
    apiFetch("/api/office/members")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setMembers(data);
      })
      .catch(() => {});
  }, []);

  const membersMap: Record<string, string> = Object.fromEntries(
    members.map((m) => [m.id, m.name]),
  );

  const filtrirani = useMemo(() => {
    let r = periodFilter(svi, period);
    if (macroTip === "rociste_sastanak")
      r = r.filter((x) => ROCISTE_VRSTE.includes(x.vrstaRoka));
    if (macroTip === "rokovi") r = r.filter((x) => x.vrstaRoka === "procesni");
    return r;
  }, [svi, period, macroTip]);

  // PDF export
  const generirajPDF = () => {
    const doc = new jsPDF({ orientation: "landscape" });
    const datumSada = new Date().toLocaleString("hr-HR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    const PERIOD_LABEL: Record<string, string> = {
      svi: "Svi",
      tjedan: "Sljedeci tjedan",
      dvaTjedna: "Sljedeca dva tjedna",
      mjesec: "Ovaj mjesec",
    };
    const MACRO_LABEL: Record<string, string> = {
      svi: "Svi",
      rociste_sastanak: "Rocista i sastanci",
      rokovi: "Rokovi",
    };

    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("LexSuite - Rokovnik", 14, 18);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100);
    doc.text(`Generirano: ${datumSada}`, 14, 26);
    doc.text(
      `Period: ${PERIOD_LABEL[period] || period}  |  Vrsta: ${MACRO_LABEL[macroTip]}  |  Stavki: ${filtrirani.length}`,
      14,
      32,
    );
    doc.setTextColor(0);

    if (macroTip === "rociste_sastanak") {
      autoTable(doc, {
        startY: 38,
        head: [
          [
            "Datum",
            "Vrijeme",
            "Predmet",
            "Stranke",
            "Lokacija / Dvorana",
            "Sudac",
            "Zaduzena osoba",
          ],
        ],
        body: filtrirani.map((r) => {
          const { lijevo, desno } = getStrankeOrder(rokPredmetView(r.predmet));
          const stranke = desno.ime
            ? `${t(lijevo.ime)} c/a ${t(desno.ime)}`
            : t(lijevo.ime);
          const lokDvorana =
            [t(r.lokacija || ""), t(r.dvorana || "")]
              .filter(Boolean)
              .join(" / ") || "\u2014";
          const zaduzena = membersMap[r.zaduzenaOsoba]
            ? t(membersMap[r.zaduzenaOsoba])
            : t(r.zaduzenaOsoba || "\u2014");
          return [
            new Date(r.datum).toLocaleDateString("hr-HR"),
            r.vrijeme || "\u2014",
            t(r.predmet?.oznaka || ""),
            stranke,
            lokDvorana,
            t(r.sudacRoka || "\u2014"),
            zaduzena,
          ];
        }),
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: {
          fillColor: [30, 25, 20],
          textColor: 255,
          fontStyle: "bold",
        },
        alternateRowStyles: { fillColor: [250, 248, 244] },
        columnStyles: {
          0: { cellWidth: 24 },
          1: { cellWidth: 16 },
          2: { cellWidth: 24 },
          3: { cellWidth: 50 },
          4: { cellWidth: 44 },
          5: { cellWidth: 36 },
          6: { cellWidth: 36 },
        },
      });
    } else if (macroTip === "rokovi") {
      autoTable(doc, {
        startY: 38,
        head: [
          ["Datum", "Predmet", "Stranke", "Naziv / Opis", "Zaduzena osoba"],
        ],
        body: filtrirani.map((r) => {
          const { lijevo, desno } = getStrankeOrder(rokPredmetView(r.predmet));
          const stranke = desno.ime
            ? `${t(lijevo.ime)} c/a ${t(desno.ime)}`
            : t(lijevo.ime);
          const zaduzena = membersMap[r.zaduzenaOsoba]
            ? t(membersMap[r.zaduzenaOsoba])
            : t(r.zaduzenaOsoba || "\u2014");
          const opis = r.napomena
            ? `${t(r.naziv)} \u2014 ${t(r.napomena)}`
            : t(r.naziv);
          return [
            new Date(r.datum).toLocaleDateString("hr-HR"),
            t(r.predmet?.oznaka || ""),
            stranke,
            opis,
            zaduzena,
          ];
        }),
        styles: { fontSize: 9, cellPadding: 3.5 },
        headStyles: {
          fillColor: [30, 25, 20],
          textColor: 255,
          fontStyle: "bold",
        },
        alternateRowStyles: { fillColor: [250, 248, 244] },
        columnStyles: {
          0: { cellWidth: 28 },
          1: { cellWidth: 28 },
          2: { cellWidth: 52 },
          3: { cellWidth: 100 },
          4: { cellWidth: 40 },
        },
      });
    } else {
      autoTable(doc, {
        startY: 38,
        head: [
          [
            "Datum",
            "Vrsta",
            "Predmet",
            "Stranke",
            "Naziv",
            "Lokacija / Sudac",
            "Zaduzena osoba",
          ],
        ],
        body: filtrirani.map((r) => {
          const isProc = r.vrstaRoka === "procesni";
          const { lijevo, desno } = getStrankeOrder(rokPredmetView(r.predmet));
          const stranke = desno.ime
            ? `${t(lijevo.ime)} c/a ${t(desno.ime)}`
            : t(lijevo.ime);
          const lokSudac = isProc
            ? "\u2014"
            : [t(r.lokacija || ""), t(r.sudacRoka || "")]
                .filter(Boolean)
                .join(" / ") || "\u2014";
          const zaduzena = membersMap[r.zaduzenaOsoba]
            ? t(membersMap[r.zaduzenaOsoba])
            : t(r.zaduzenaOsoba || "\u2014");
          return [
            new Date(r.datum).toLocaleDateString("hr-HR"),
            t(VRSTA_LABEL[r.vrstaRoka] || r.vrstaRoka),
            t(r.predmet?.oznaka || ""),
            stranke,
            t(r.naziv),
            lokSudac,
            zaduzena,
          ];
        }),
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: {
          fillColor: [30, 25, 20],
          textColor: 255,
          fontStyle: "bold",
        },
        alternateRowStyles: { fillColor: [250, 248, 244] },
        columnStyles: {
          0: { cellWidth: 24 },
          1: { cellWidth: 22 },
          2: { cellWidth: 24 },
          3: { cellWidth: 48 },
          4: { cellWidth: 48 },
          5: { cellWidth: 40 },
          6: { cellWidth: 32 },
        },
      });
    }

    const suffix =
      macroTip === "rokovi"
        ? "-rokovi"
        : macroTip === "rociste_sastanak"
          ? "-rocista"
          : "";
    doc.save(`rokovnik${suffix}-${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  // Render
  const isRokovi = macroTip === "rokovi";
  const isRocista = macroTip === "rociste_sastanak";

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Rokovnik</h2>
          <p>Svi rokovi iz svih predmeta</p>
        </div>
      </div>

      <div className="card">
        <div className="card-header" style={{ flexWrap: "wrap", gap: 10 }}>
          <ScheduleBookFilterForm
            period={period}
            macroTip={macroTip}
            onPeriodChange={setPeriod}
            onMacroTipChange={setMacroTip}
          />

          <button
            className="btn btn-primary btn-sm"
            onClick={generirajPDF}
            disabled={filtrirani.length === 0}
          >
            Generiraj PDF
          </button>
        </div>

        {!loading && (
          <div
            style={{
              padding: "8px 24px",
              borderBottom: "1px solid var(--border)",
              fontSize: 12,
              color: "var(--ink-3)",
              background: "var(--surface-2)",
            }}
          >
            {filtrirani.length} {filtrirani.length === 1 ? "stavka" : "stavki"}
            {macroTip !== "svi" && (
              <span style={{ marginLeft: 6 }}>
                {"\u2014"} {isRocista ? "rocista i sastanci" : "rokovi"}
              </span>
            )}
          </div>
        )}

        <div className="card-body" style={{ padding: 0 }}>
          {loading ? (
            <div
              style={{
                padding: 40,
                textAlign: "center",
                color: "var(--ink-3)",
              }}
            >
              Ucitavanje...
            </div>
          ) : filtrirani.length === 0 ? (
            <div className="empty" style={{ padding: 40 }}>
              <div className="empty-icon">&#x1F4C5;</div>
              <p>Nema rokova za odabrane filtere.</p>
            </div>
          ) : (
            <ScheduleBookTable
              rokovi={filtrirani}
              macroTip={macroTip}
              membersMap={membersMap}
              onSelectPredmet={onSelectCase}
            />
          )}
        </div>
      </div>
    </div>
  );
}
