import { useState } from "react";
import type { TipKlijenta } from "@lexsuite/shared";

export interface ClientFormData {
  naziv: string;
  oib: string;
  tip: TipKlijenta;
  email: string;
  telefon: string;
  adresa: string;
  biljeske: string;
}

export interface ClientFormProps {
  initialData?: ClientFormData | null;
  onSave: (data: ClientFormData) => Promise<void>;
  onCancel: () => void;
}

const EMPTY_FORM: ClientFormData = {
  naziv: "",
  oib: "",
  tip: "fizicka",
  email: "",
  telefon: "",
  adresa: "",
  biljeske: "",
};

export const ClientForm = ({
  initialData,
  onSave,
  onCancel,
}: ClientFormProps) => {
  const [form, setForm] = useState<ClientFormData>(initialData || EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));
  const isEdit = !!initialData;

  const submit = async () => {
    if (!form.naziv.trim()) {
      setError("Naziv je obavezan.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await onSave(form);
      onCancel();
    } catch (e: any) {
      setError(e.message);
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
          <label>Ime i prezime / naziv tvrtke *</label>
          <input
            placeholder="npr. Ivan Horvat ili Horvat d.o.o."
            value={form.naziv}
            onChange={(e) => set("naziv", e.target.value)}
            disabled={loading}
          />
        </div>
        <div className="form-group">
          <label>Tip</label>
          <select
            value={form.tip}
            onChange={(e) => set("tip", e.target.value)}
            disabled={loading}
          >
            <option value="fizicka">Fizicka osoba</option>
            <option value="pravna">Pravna osoba</option>
          </select>
        </div>
        <div className="form-group">
          <label>OIB</label>
          <input
            placeholder="11 znamenki"
            maxLength={11}
            value={form.oib}
            onChange={(e) => set("oib", e.target.value.replace(/\D/g, ""))}
            disabled={loading}
          />
        </div>
        <div className="form-group">
          <label>Email</label>
          <input
            type="email"
            placeholder="email@primjer.hr"
            value={form.email}
            onChange={(e) => set("email", e.target.value)}
            disabled={loading}
          />
        </div>
        <div className="form-group">
          <label>Telefon</label>
          <input
            placeholder="+385 91 234 5678"
            value={form.telefon}
            onChange={(e) => set("telefon", e.target.value)}
            disabled={loading}
          />
        </div>
        <div className="form-group full">
          <label>Adresa</label>
          <input
            placeholder="Ulica i broj, Grad"
            value={form.adresa}
            onChange={(e) => set("adresa", e.target.value)}
            disabled={loading}
          />
        </div>
        <div className="form-group full">
          <label>Biljeske</label>
          <textarea
            placeholder="Interne napomene o klijentu..."
            value={form.biljeske}
            onChange={(e) => set("biljeske", e.target.value)}
            disabled={loading}
          />
        </div>
      </div>
      <div className="modal-footer">
        <button className="btn btn-ghost" onClick={onCancel} disabled={loading}>
          Odustani
        </button>
        <button className="btn btn-primary" onClick={submit} disabled={loading}>
          {loading
            ? "Spremam..."
            : isEdit
              ? "Spremi izmjene"
              : "Dodaj klijenta"}
        </button>
      </div>
    </>
  );
};
