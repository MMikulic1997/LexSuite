import { useState } from "react";
import type { Predmet } from "@lexsuite/shared";

export interface PredmetEditFormProps {
  predmet: Predmet;
  onUpdate: (data: Record<string, any>) => Promise<void>;
  onCancel: () => void;
}

export const PredmetEditForm = ({
  predmet,
  onUpdate,
  onCancel,
}: PredmetEditFormProps) => {
  const isSporni = predmet.vrsta === "SPORNI";

  const [form, setForm] = useState({
    nazivPredmeta: predmet.nazivPredmeta || "",
    poslovniBroj: predmet.poslovniBroj || "",
    vps: predmet.vps || "",
    sud: predmet.sud || "",
    sudac: predmet.sudac || "",
    opis: predmet.opis || "",
    status: predmet.status,
    stranaUmjesaca: predmet.stranaUmjesaca || "tuzitelj",
  });

  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    await onUpdate(form);
    onCancel();
  };

  return (
    <>
      <div className="form-grid">
        <div className="form-group full">
          <label>Naziv predmeta *</label>
          <input
            value={form.nazivPredmeta}
            onChange={(e) => set("nazivPredmeta", e.target.value)}
          />
        </div>
        {isSporni && (
          <>
            <div className="form-group">
              <label>Sud</label>
              <input
                placeholder="npr. Opcinski sud Zagreb"
                value={form.sud}
                onChange={(e) => set("sud", e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Sudac</label>
              <input
                value={form.sudac}
                onChange={(e) => set("sudac", e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>VPS - Vrijednost predmeta spora</label>
              <input
                placeholder="npr. 50.000,00 EUR"
                value={form.vps}
                onChange={(e) => set("vps", e.target.value)}
              />
            </div>
            {predmet.stranka?.uloga === "Umješač" && (
              <div className="form-group">
                <label>Strana umjesaca</label>
                <select
                  value={form.stranaUmjesaca}
                  onChange={(e) => set("stranaUmjesaca", e.target.value)}
                >
                  <option value="tuzitelj">Na strani tuzitelja</option>
                  <option value="tuzenik">Na strani tuzenika</option>
                </select>
              </div>
            )}
          </>
        )}
        <div className="form-group">
          <label>
            {isSporni ? "Poslovni broj suda" : "Poslovni broj / referenca"}
          </label>
          <input
            placeholder={
              isSporni
                ? "npr. P-123/2025"
                : "npr. Ugovor-2025-001 (opcionalno)"
            }
            value={form.poslovniBroj}
            onChange={(e) => set("poslovniBroj", e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Status</label>
          <select
            value={form.status}
            onChange={(e) => set("status", e.target.value)}
          >
            <option value="aktivan">Aktivan</option>
            <option value="zatvoren">Zatvoren</option>
            <option value="mirovanje">Mirovanje</option>
          </select>
        </div>
        <div className="form-group full">
          <label>Opis predmeta</label>
          <textarea
            value={form.opis}
            onChange={(e) => set("opis", e.target.value)}
          />
        </div>
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
        <button className="btn btn-ghost btn-sm" onClick={onCancel}>
          Odustani
        </button>
        <button className="btn btn-gold btn-sm" onClick={save}>
          Spremi
        </button>
      </div>
    </>
  );
};
