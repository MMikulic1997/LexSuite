import { useState } from "react";
import { apiFetch } from "../../api";
import type { User } from "@lexsuite/shared";

export interface AddUserFormProps {
  onCreated: (user: User, otp: string) => void;
  onCancel: () => void;
}

interface RoleOption {
  value: string;
  label: string;
}

const ROLE_OPTIONS_NEW: RoleOption[] = [
  { value: "odvjetnik", label: "Odvjetnik" },
  { value: "vjezbenik", label: "Vjezbenik" },
  { value: "administracija", label: "Administracija" },
];

export const AddUserForm = ({ onCreated, onCancel }: AddUserFormProps) => {
  const [form, setForm] = useState({ name: "", email: "", role: "odvjetnik" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError("Ime je obavezno.");
      return;
    }
    if (!form.email.trim()) {
      setError("Email je obavezan.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Greska pri kreiranju.");
        return;
      }
      onCreated(data.user, data.otp);
    } catch {
      setError("Nije moguce spojiti se na server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <p style={{ fontSize: 13, color: "var(--ink-3)", marginBottom: 24 }}>
        Generirat ce se privremena lozinka koju trebate proslijediti korisniku.
      </p>

      {error && (
        <div
          style={{
            background: "var(--red-pale)",
            border: "1px solid #FECACA",
            borderRadius: 6,
            padding: "10px 14px",
            marginBottom: 18,
            fontSize: 13,
            color: "var(--red)",
          }}
        >
          {error}
        </div>
      )}

      <form onSubmit={submit}>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label>Ime i prezime</label>
          <input
            type="text"
            placeholder="Ana Anic"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            autoFocus
            disabled={loading}
          />
        </div>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label>Email</label>
          <input
            type="email"
            placeholder="ana@ured.hr"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            disabled={loading}
          />
        </div>
        <div className="form-group" style={{ marginBottom: 24 }}>
          <label>Uloga</label>
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            disabled={loading}
          >
            {ROLE_OPTIONS_NEW.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onCancel}
            disabled={loading}
            style={{ flex: 1, justifyContent: "center" }}
          >
            Odustani
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
            style={{ flex: 1, justifyContent: "center" }}
          >
            {loading ? "Kreiranje..." : "Kreiraj"}
          </button>
        </div>
      </form>
    </>
  );
};
