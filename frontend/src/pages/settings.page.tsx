import { useState, useEffect, useCallback } from "react";
import { apiFetch } from "../api";
import { Modal } from "@mantine/core";
import { UsersTable } from "../components/tables";
import { AddUserForm, DeleteUserForm } from "../components/forms";
import type { User } from "@lexsuite/shared";

// Add user modal (wrapper)
interface AddUserModalProps {
  onClose: () => void;
  onCreated: (user: User, otp: string) => void;
}

function AddUserModal({ onClose, onCreated }: AddUserModalProps) {
  return (
    <Modal opened onClose={onClose} title="Dodaj korisnika" size={440}>
      <AddUserForm onCreated={onCreated} onCancel={onClose} />
    </Modal>
  );
}

// OTP modal
interface OtpModalProps {
  user: User;
  otp: string;
  onClose: () => void;
}

function OtpModal({ user, otp, onClose }: OtpModalProps) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(otp).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <Modal opened onClose={onClose} title="Korisnik kreiran">
      <div style={{ textAlign: "center" }}>
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: "50%",
            background: "var(--green-pale)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 16px",
          }}
        >
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
            <path
              d="M4 11l5 5L18 6"
              stroke="var(--green)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <p style={{ fontSize: 13, color: "var(--ink-3)", marginBottom: 24 }}>
          <strong style={{ color: "var(--ink-2)" }}>{user.name}</strong> (
          {user.email}) je uspjesno dodan.
          <br />
          Proslijedite ovu privremenu lozinku korisniku. Prikazuje se samo
          jednom.
        </p>

        <div
          style={{
            background: "var(--surface-3)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius)",
            padding: "14px 18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            marginBottom: 24,
          }}
        >
          <code
            style={{
              fontFamily: "monospace",
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: 3,
              color: "var(--ink)",
            }}
          >
            {otp}
          </code>
          <button
            onClick={copy}
            style={{
              background: copied ? "var(--green-pale)" : "var(--surface)",
              border: `1px solid ${copied ? "var(--green)" : "var(--border)"}`,
              borderRadius: 6,
              padding: "6px 12px",
              fontSize: 12,
              fontWeight: 500,
              cursor: "pointer",
              color: copied ? "var(--green)" : "var(--ink-2)",
              transition: "all .15s",
            }}
          >
            {copied ? "Kopirano!" : "Kopiraj"}
          </button>
        </div>

        <button
          className="btn btn-primary"
          onClick={onClose}
          style={{ width: "100%", justifyContent: "center" }}
        >
          Zatvori
        </button>
      </div>
    </Modal>
  );
}

// Delete user modal
interface DeleteUserModalProps {
  user: User;
  onClose: () => void;
  onDeleted: (id: string) => void;
}

function DeleteUserModal({ user, onClose, onDeleted }: DeleteUserModalProps) {
  return (
    <Modal opened onClose={onClose} title="Obrisi korisnika" size={440}>
      <DeleteUserForm user={user} onDeleted={onDeleted} onCancel={onClose} />
    </Modal>
  );
}

// Main page
export default function SettingsPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [otpData, setOtpData] = useState<{ user: User; otp: string } | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch("/api/users");
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Greska pri dohvatu korisnika.");
        return;
      }
      setUsers(await res.json());
    } catch {
      setError("Nije moguce dohvatiti korisnike.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleCreated = (user: User, otp: string) => {
    setShowAdd(false);
    setUsers((prev) => [...prev, user]);
    setOtpData({ user, otp });
  };

  const handleUpdate = (updated: User) => {
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
  };

  const handleDeleted = (id: string) => {
    setDeleteTarget(null);
    setUsers((prev) => prev.filter((u) => u.id !== id));
  };

  return (
    <div className="page-inner">
      {/* Header */}
      <div className="page-header" style={{ marginBottom: 28 }}>
        <div>
          <h1
            style={{
              fontSize: 22,
              fontWeight: 700,
              color: "var(--ink)",
              letterSpacing: "-.4px",
            }}
          >
            Korisnici ureda
          </h1>
          <p style={{ fontSize: 13, color: "var(--ink-3)", marginTop: 3 }}>
            Upravljajte korisnicima i njihovim ulogama
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
          + Dodaj korisnika
        </button>
      </div>

      {/* Error */}
      {error && (
        <div
          style={{
            background: "var(--red-pale)",
            border: "1px solid #FECACA",
            borderRadius: 8,
            padding: "12px 16px",
            marginBottom: 20,
            fontSize: 13,
            color: "var(--red)",
          }}
        >
          {error}
        </div>
      )}

      {/* Table card */}
      <div
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-lg)",
          boxShadow: "var(--shadow-sm)",
          overflow: "hidden",
        }}
      >
        {loading ? (
          <div
            style={{
              padding: "48px 24px",
              textAlign: "center",
              color: "var(--ink-3)",
              fontSize: 14,
            }}
          >
            Ucitavanje...
          </div>
        ) : users.length === 0 ? (
          <div
            style={{
              padding: "48px 24px",
              textAlign: "center",
              color: "var(--ink-3)",
              fontSize: 14,
            }}
          >
            Nema korisnika u uredu.
          </div>
        ) : (
          <UsersTable
            users={users}
            onUpdate={handleUpdate}
            onDelete={setDeleteTarget}
          />
        )}
      </div>

      {showAdd && (
        <AddUserModal
          onClose={() => setShowAdd(false)}
          onCreated={handleCreated}
        />
      )}
      {otpData && (
        <OtpModal
          user={otpData.user}
          otp={otpData.otp}
          onClose={() => setOtpData(null)}
        />
      )}
      {deleteTarget && (
        <DeleteUserModal
          user={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDeleted={handleDeleted}
        />
      )}
    </div>
  );
}
