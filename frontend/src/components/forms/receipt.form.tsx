import { useState } from "react";
import type { CreateStavkaRequest } from "@lexsuite/shared";

export interface ReceiptFormProps {
  onSave: (data: CreateStavkaRequest) => Promise<void>;
  onCancel: () => void;
}

export const ReceiptForm = ({ onSave, onCancel }: ReceiptFormProps) => {
  const [form, setForm] = useState({
    opis: "",
    datum: "",
    iznos: "",
    pdv: false,
    napomena: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    if (!form.opis.trim()) {
      setError("Opis radnje je obavezan.");
      return;
    }
    if (!form.datum) {
      setError("Datum je obavezan.");
      return;
    }
    const iznos = parseFloat(form.iznos);
    if (!form.iznos || isNaN(iznos) || iznos <= 0) {
      setError("Iznos mora biti pozitivan broj.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await onSave({
        opis: form.opis.trim(),
        datum: form.datum,
        iznos,
        pdv: form.pdv,
        napomena: form.napomena.trim(),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {error && (
        <div style={{ color: "var(--red)", marginBottom: 16, fontSize: 13 }}>
          {error}
        </div>
      )}
      <div className="form-grid">
        <div className="form-group full">
          <label>Opis radnje *</label>
          <input
            placeholder="npr. Zastupanje na rocistu, Sastavljanje podneska..."
            value={form.opis}
            onChange={(e) => set("opis", e.target.value)}
            autoFocus
          />
        </div>
        <div className="form-group">
          <label>Datum radnje *</label>
          <input
            type="date"
            value={form.datum}
            onChange={(e) => set("datum", e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Iznos (EUR) *</label>
          <input
            type="number"
            min="0"
            step="0.01"
            placeholder="0.00"
            value={form.iznos}
            onChange={(e) => set("iznos", e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>PDV (25%)</label>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              paddingTop: 8,
            }}
          >
            <input
              type="checkbox"
              id="pdv-chk"
              checked={form.pdv}
              onChange={(e) => set("pdv", e.target.checked)}
              style={{ width: 16, height: 16, cursor: "pointer" }}
            />
            <label
              htmlFor="pdv-chk"
              style={{
                fontWeight: 400,
                fontSize: 13,
                cursor: "pointer",
                marginBottom: 0,
              }}
            >
              Primjenjuje se PDV
            </label>
          </div>
        </div>
        <div className="form-group full">
          <label>Napomena (opcionalno)</label>
          <input
            placeholder="Kratka napomena..."
            value={form.napomena}
            onChange={(e) => set("napomena", e.target.value)}
          />
        </div>
      </div>
      <div className="modal-footer">
        <button className="btn btn-ghost" onClick={onCancel}>
          Odustani
        </button>
        <button className="btn btn-primary" onClick={submit} disabled={loading}>
          Dodaj stavku
        </button>
      </div>
    </>
  );
};
