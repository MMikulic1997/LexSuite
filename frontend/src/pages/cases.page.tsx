import { useState, useEffect, Fragment } from "react";
import { api } from "../utils/api";
import { apiFetch } from "../api";
import { PredmetEditForm } from "../components/forms";
import { ReceiptModal } from "../components/modals";
import type { CreateStavkaRequest } from "@lexsuite/shared";
import DatumBox from "../components/DatumBox";
import { getStrankeOrder } from "../utils/strankeUtils";
import type {
  Predmet,
  Rok,
  Dokument,
  Zadatak,
  TijekUnos,
  StavkaTroskovnika,
  OfficeMember,
  VrstaRoka,
} from "@lexsuite/shared";

function formatDatum(iso: string): string {
  return new Date(iso).toLocaleDateString("hr-HR");
}

// Naslovnica
interface NaslovnicaProps {
  predmet: Predmet;
  onUpdate: (data: Record<string, any>) => Promise<void>;
  onSelectKlijent?: (id: string) => void;
}

function Naslovnica({ predmet, onUpdate, onSelectKlijent }: NaslovnicaProps) {
  const isSporni = predmet.vrsta === "SPORNI";

  const [editMode, setEditMode] = useState(false);

  const handleUpdate = async (data: Record<string, any>) => {
    await onUpdate(data);
    setEditMode(false);
  };

  const InfoRow = ({
    label,
    value,
    mono,
  }: {
    label: string;
    value?: string;
    mono?: boolean;
  }) =>
    value ? (
      <div>
        <div
          style={{
            fontSize: 11,
            textTransform: "uppercase",
            letterSpacing: ".5px",
            color: "var(--ink-3)",
            marginBottom: 3,
          }}
        >
          {label}
        </div>
        <div
          style={{
            fontWeight: 500,
            fontFamily: mono ? "monospace" : undefined,
          }}
        >
          {value}
        </div>
      </div>
    ) : null;

  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">Osnovne informacije</span>
        {!editMode && (
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setEditMode(true)}
          >
            Uredi
          </button>
        )}
      </div>
      <div className="card-body">
        {editMode ? (
          <PredmetEditForm
            predmet={predmet}
            onUpdate={handleUpdate}
            onCancel={() => setEditMode(false)}
          />
        ) : (
          <div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 20,
                marginBottom: predmet.opis ? 20 : 0,
              }}
            >
              {isSporni ? (
                (() => {
                  const { lijevo, desno } = getStrankeOrder(predmet);
                  return (
                    <>
                      <InfoRow
                        label={`${lijevo.uloga || "Stranka"}${lijevo.isKlijent ? " (nas klijent)" : ""}`}
                        value={lijevo.ime}
                      />
                      {lijevo.oib && (
                        <InfoRow
                          label={`${lijevo.uloga || "Stranka"} OIB`}
                          value={lijevo.oib}
                          mono
                        />
                      )}
                      {desno.ime && (
                        <InfoRow
                          label={`${desno.uloga || "Protustranka"}${desno.isKlijent ? " (nas klijent)" : ""}`}
                          value={desno.ime}
                        />
                      )}
                      {desno.oib && (
                        <InfoRow
                          label={`${desno.uloga || "Protustranka"} OIB`}
                          value={desno.oib}
                          mono
                        />
                      )}
                      {predmet.stranka?.uloga === "Umje\u0161a\u010D" && (
                        <InfoRow
                          label="Strana umjesaca"
                          value={
                            predmet.stranaUmjesaca === "tuzenik"
                              ? "Na strani tuzenika"
                              : "Na strani tuzitelja"
                          }
                        />
                      )}
                    </>
                  );
                })()
              ) : (
                <>
                  <InfoRow label="Klijent" value={predmet.stranka?.ime} />
                  {predmet.stranka?.oib && (
                    <InfoRow label="OIB" value={predmet.stranka.oib} mono />
                  )}
                </>
              )}
              {isSporni && predmet.sud && (
                <InfoRow label="Sud" value={predmet.sud} />
              )}
              {isSporni && predmet.sudac && (
                <InfoRow label="Sudac" value={predmet.sudac} />
              )}
              {predmet.poslovniBroj && (
                <InfoRow
                  label={
                    isSporni
                      ? "Poslovni broj suda"
                      : "Poslovni broj / referenca"
                  }
                  value={predmet.poslovniBroj}
                />
              )}
              {isSporni && predmet.vps && (
                <InfoRow label="VPS" value={predmet.vps} />
              )}
              {predmet.klijent && (
                <div>
                  <div
                    style={{
                      fontSize: 11,
                      textTransform: "uppercase",
                      letterSpacing: ".5px",
                      color: "var(--ink-3)",
                      marginBottom: 3,
                    }}
                  >
                    Klijent ureda
                  </div>
                  <button
                    onClick={() => onSelectKlijent?.(predmet.klijent!.id)}
                    style={{
                      background: "none",
                      border: "none",
                      color: "var(--gold)",
                      cursor: "pointer",
                      fontSize: 14,
                      fontWeight: 600,
                      padding: 0,
                      textDecoration: "underline",
                    }}
                  >
                    {predmet.klijent.naziv}
                  </button>
                  {predmet.ulogaKlijenta && (
                    <div
                      style={{
                        fontSize: 12,
                        color: "var(--ink-3)",
                        marginTop: 3,
                      }}
                    >
                      {predmet.ulogaKlijenta}
                    </div>
                  )}
                </div>
              )}
            </div>
            {predmet.opis && (
              <div
                style={{ borderTop: "1px solid var(--border)", paddingTop: 16 }}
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
                  Opis
                </div>
                <p style={{ lineHeight: 1.7, color: "var(--ink-2)" }}>
                  {predmet.opis}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// Rokovnik
const VRSTA_LABEL: Record<string, string> = {
  rociste: "Rociste",
  sastanak: "Sastanak",
  ostalo: "Ostalo",
};
const EMPTY_ROK_FORM = {
  vrstaRoka: "rociste",
  naziv: "",
  datum: "",
  vrijeme: "",
  lokacija: "",
  sudacRoka: "",
  dvorana: "",
  napomena: "",
  zaduzenaOsoba: "",
};

interface RokovnikProps {
  predmet: Predmet;
  onRefresh: () => void;
}

function Rokovnik({ predmet, onRefresh }: RokovnikProps) {
  const [modal, setModal] = useState(false);
  const [editRok, setEditRok] = useState<Rok | null>(null);
  const [tipRoka, setTipRoka] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_ROK_FORM);
  const [error, setError] = useState("");
  const [members, setMembers] = useState<OfficeMember[]>([]);
  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    apiFetch("/api/office/members")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setMembers(data);
      })
      .catch(() => {});
  }, []);

  const openAdd = () => {
    setEditRok(null);
    setTipRoka(null);
    setForm(EMPTY_ROK_FORM);
    setError("");
    setModal(true);
  };

  const openEdit = (rok: Rok) => {
    const isProc = rok.vrstaRoka === "procesni";
    setEditRok(rok);
    setTipRoka(isProc ? "procesni" : "rociste_sastanak");
    setForm({
      vrstaRoka: rok.vrstaRoka,
      naziv: rok.naziv,
      datum: rok.datum ? rok.datum.slice(0, 10) : "",
      vrijeme: rok.vrijeme || "",
      lokacija: rok.lokacija || "",
      sudacRoka: rok.sudacRoka || "",
      dvorana: rok.dvorana || "",
      napomena: rok.napomena || "",
      zaduzenaOsoba: rok.zaduzenaOsoba || "",
    });
    setError("");
    setModal(true);
  };

  const closeModal = () => {
    setModal(false);
    setEditRok(null);
    setTipRoka(null);
    setForm(EMPTY_ROK_FORM);
    setError("");
  };

  const submit = async () => {
    if (!form.datum) {
      setError("Datum je obavezan.");
      return;
    }
    if (tipRoka === "procesni" && !form.naziv.trim()) {
      setError("Naziv roka je obavezan.");
      return;
    }
    setError("");
    const isProc = tipRoka === "procesni";
    const isRociste = !isProc && form.vrstaRoka === "rociste";
    const payload = {
      vrstaRoka: (isProc ? "procesni" : form.vrstaRoka) as VrstaRoka,
      naziv: isProc ? form.naziv.trim() : VRSTA_LABEL[form.vrstaRoka],
      datum: form.datum,
      vrijeme: isProc ? "" : form.vrijeme,
      lokacija: isProc ? "" : form.lokacija,
      sudacRoka: isRociste ? form.sudacRoka : "",
      dvorana: isRociste ? form.dvorana : "",
      napomena: form.napomena,
      zaduzenaOsoba: form.zaduzenaOsoba,
    };
    if (editRok) {
      await api.updateRok(predmet.id, editRok.id, payload);
    } else {
      await api.createRok(predmet.id, payload as any);
    }
    closeModal();
    onRefresh();
  };

  const toggle = async (rok: Rok) => {
    await api.updateRok(predmet.id, rok.id, { dovrseno: !rok.dovrseno });
    onRefresh();
  };

  const del = async (rokId: string) => {
    if (!window.confirm("Brisanje roka?")) return;
    await api.deleteRok(predmet.id, rokId);
    onRefresh();
  };

  const sorted = [...predmet.rokovi].sort(
    (a, b) => new Date(a.datum).getTime() - new Date(b.datum).getTime(),
  );
  const nadolazeci = sorted.filter(
    (r) => !r.dovrseno && new Date(r.datum) >= new Date(),
  );
  const prosliDovrseni = sorted.filter(
    (r) => r.dovrseno || new Date(r.datum) < new Date(),
  );

  const RokRow = ({ rok }: { rok: Rok }) => {
    const isProc = rok.vrstaRoka === "procesni";
    return (
      <div className={`rok-item${rok.dovrseno ? " rok-dovrseno" : ""}`}>
        <DatumBox iso={rok.datum} />
        <div className="rok-info">
          <div className="rok-naziv">
            {rok.naziv}
            <span
              style={{
                marginLeft: 8,
                fontSize: 11,
                borderRadius: 4,
                padding: "2px 6px",
                background: isProc ? "var(--blue-pale)" : "var(--border)",
                color: isProc ? "var(--blue)" : "var(--ink-2)",
              }}
            >
              {isProc ? "Procesni rok" : VRSTA_LABEL[rok.vrstaRoka] || "Ostalo"}
            </span>
          </div>
          {!isProc &&
            (rok.vrijeme || rok.lokacija || rok.dvorana || rok.sudacRoka) && (
              <div className="rok-napomena">
                {[
                  rok.vrijeme && `${rok.vrijeme}`,
                  rok.lokacija && `${rok.lokacija}`,
                  rok.dvorana && `${rok.dvorana}`,
                  rok.sudacRoka && `${rok.sudacRoka}`,
                ]
                  .filter(Boolean)
                  .map((item, i, arr) => (
                    <Fragment key={i}>
                      <span>{item}</span>
                      {i < arr.length - 1 && (
                        <span style={{ margin: "0 6px", opacity: 0.4 }}>
                          {"\u00B7"}
                        </span>
                      )}
                    </Fragment>
                  ))}
              </div>
            )}
          {rok.napomena && <div className="rok-napomena">{rok.napomena}</div>}
          {rok.zaduzenaOsoba && (
            <div className="rok-napomena">
              {members.find((m) => m.id === rok.zaduzenaOsoba)?.name ||
                rok.zaduzenaOsoba}
            </div>
          )}
        </div>
        <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
          <button
            className="btn btn-sm btn-ghost"
            onClick={() => openEdit(rok)}
            title="Uredi rok"
          >
            Uredi
          </button>
          <button
            className="btn btn-sm btn-ghost"
            onClick={() => toggle(rok)}
            title={rok.dovrseno ? "Oznaci nedovrsenim" : "Oznaci dovrsenim"}
          >
            {rok.dovrseno ? "\u21A9" : "\u2713"}
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => del(rok.id)}>
            x
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="card">
        <div className="card-header">
          <span className="card-title">Rokovnik</span>
          <button className="btn btn-primary btn-sm" onClick={openAdd}>
            + Dodaj rok
          </button>
        </div>
        <div className="card-body">
          {predmet.rokovi.length === 0 ? (
            <div className="empty">
              <div className="empty-icon">&#x1F4C5;</div>
              <p>Nema unesenih rokova.</p>
            </div>
          ) : (
            <>
              {nadolazeci.length > 0 && (
                <>
                  <div
                    style={{
                      fontSize: 11,
                      textTransform: "uppercase",
                      letterSpacing: ".8px",
                      color: "var(--ink-3)",
                      marginBottom: 8,
                      fontWeight: 500,
                    }}
                  >
                    Nadolazeci
                  </div>
                  {nadolazeci.map((r) => (
                    <RokRow key={r.id} rok={r} />
                  ))}
                </>
              )}
              {prosliDovrseni.length > 0 && (
                <div style={{ marginTop: nadolazeci.length ? 20 : 0 }}>
                  <div
                    style={{
                      fontSize: 11,
                      textTransform: "uppercase",
                      letterSpacing: ".8px",
                      color: "var(--ink-3)",
                      marginBottom: 8,
                      fontWeight: 500,
                    }}
                  >
                    Prosli / Dovrseni
                  </div>
                  {prosliDovrseni.map((r) => (
                    <RokRow key={r.id} rok={r} />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {modal && (
        <div
          className="modal-overlay"
          onClick={(e) => e.target === e.currentTarget && closeModal()}
        >
          <div className="modal">
            <div className="modal-header">
              <span className="modal-title">
                {editRok ? "Uredi rok" : "Novi rok"}
              </span>
              <button className="btn-close" onClick={closeModal}>
                x
              </button>
            </div>
            <div className="modal-body">
              {error && (
                <div
                  style={{
                    color: "var(--red)",
                    marginBottom: 12,
                    fontSize: 13,
                  }}
                >
                  {error}
                </div>
              )}
              {!tipRoka ? (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 12,
                  }}
                >
                  <button
                    onClick={() => {
                      setTipRoka("rociste_sastanak");
                      set("vrstaRoka", "rociste");
                    }}
                    style={{
                      padding: "20px 16px",
                      border: "1.5px solid var(--border)",
                      borderRadius: 8,
                      background: "var(--surface-2)",
                      cursor: "pointer",
                      textAlign: "left",
                      transition: "border-color .15s, background .15s",
                    }}
                  >
                    <div style={{ fontSize: 24, marginBottom: 10 }}>
                      &#x1F4C5;
                    </div>
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: 14,
                        marginBottom: 5,
                        color: "var(--ink)",
                      }}
                    >
                      Rociste / Sastanak
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: "var(--ink-3)",
                        lineHeight: 1.5,
                      }}
                    >
                      Datum, vrijeme i lokacija
                    </div>
                  </button>
                  <button
                    onClick={() => setTipRoka("procesni")}
                    style={{
                      padding: "20px 16px",
                      border: "1.5px solid var(--border)",
                      borderRadius: 8,
                      background: "var(--surface-2)",
                      cursor: "pointer",
                      textAlign: "left",
                      transition: "border-color .15s, background .15s",
                    }}
                  >
                    <div style={{ fontSize: 24, marginBottom: 10 }}>
                      &#x23F1;
                    </div>
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: 14,
                        marginBottom: 5,
                        color: "var(--ink)",
                      }}
                    >
                      Procesni rok
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: "var(--ink-3)",
                        lineHeight: 1.5,
                      }}
                    >
                      Naziv (Zalba, Ocitovanje...) i datum
                    </div>
                  </button>
                </div>
              ) : (
                <div className="form-grid">
                  {!editRok && (
                    <div
                      className="form-group full"
                      style={{ marginBottom: 0 }}
                    >
                      <button
                        onClick={() => {
                          setTipRoka(null);
                          setError("");
                        }}
                        style={{
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          color: "var(--ink-3)",
                          fontSize: 13,
                          padding: "0 0 4px 0",
                          display: "flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        &larr; Promijeni vrstu
                      </button>
                    </div>
                  )}
                  {tipRoka === "rociste_sastanak" ? (
                    <>
                      <div className="form-group">
                        <label>Vrsta *</label>
                        <select
                          value={form.vrstaRoka}
                          onChange={(e) => set("vrstaRoka", e.target.value)}
                        >
                          <option value="rociste">Rociste</option>
                          <option value="sastanak">Sastanak</option>
                          <option value="ostalo">Ostalo</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Datum *</label>
                        <input
                          type="date"
                          value={form.datum}
                          onChange={(e) => set("datum", e.target.value)}
                        />
                      </div>
                      <div className="form-group">
                        <label>Vrijeme</label>
                        <input
                          type="time"
                          value={form.vrijeme}
                          onChange={(e) => set("vrijeme", e.target.value)}
                        />
                      </div>
                      <div className="form-group">
                        <label>Lokacija</label>
                        <input
                          placeholder="npr. Opcinski sud Zagreb"
                          value={form.lokacija}
                          onChange={(e) => set("lokacija", e.target.value)}
                        />
                      </div>
                      {form.vrstaRoka === "rociste" && (
                        <>
                          <div className="form-group">
                            <label>Sudac</label>
                            <input
                              placeholder="Ime i prezime suca"
                              value={form.sudacRoka}
                              onChange={(e) => set("sudacRoka", e.target.value)}
                            />
                          </div>
                          <div className="form-group">
                            <label>Dvorana / Ured</label>
                            <input
                              placeholder="npr. Sala 5"
                              value={form.dvorana}
                              onChange={(e) => set("dvorana", e.target.value)}
                            />
                          </div>
                        </>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="form-group full">
                        <label>Naziv roka *</label>
                        <input
                          placeholder="npr. Zalba, Ocitovanje, Dostava podnesaka..."
                          value={form.naziv}
                          onChange={(e) => set("naziv", e.target.value)}
                          autoFocus
                        />
                      </div>
                      <div className="form-group full">
                        <label>Datum *</label>
                        <input
                          type="date"
                          value={form.datum}
                          onChange={(e) => set("datum", e.target.value)}
                        />
                      </div>
                    </>
                  )}
                  <div className="form-group">
                    <label>Zaduzena osoba</label>
                    <select
                      value={form.zaduzenaOsoba}
                      onChange={(e) => set("zaduzenaOsoba", e.target.value)}
                    >
                      <option value="">-- Nije dodijeljeno --</option>
                      {members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group full">
                    <label>Napomena</label>
                    <textarea
                      placeholder="Dodatne informacije..."
                      value={form.napomena}
                      onChange={(e) => set("napomena", e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={closeModal}>
                Odustani
              </button>
              {tipRoka && (
                <button className="btn btn-primary" onClick={submit}>
                  {editRok ? "Spremi izmjene" : "Dodaj rok"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// Dokumenti
const DOK_IKONE: Record<string, string> = {
  tuzba: "doc",
  odgovor: "doc",
  presuda: "doc",
  rjesenje: "doc",
  nalaz: "doc",
  ostalo: "doc",
};

function formatVelicina(bytes: number): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function Dokumenti({
  predmet,
  onRefresh,
}: {
  predmet: Predmet;
  onRefresh: () => void;
}) {
  const [modal, setModal] = useState(false);
  const [uploadModal, setUploadModal] = useState(false);
  const [form, setForm] = useState({ naziv: "", vrsta: "ostalo", opis: "" });
  const [fajl, setFajl] = useState<File | null>(null);
  const [uploadForm, setUploadForm] = useState({
    naziv: "",
    vrsta: "ostalo",
    opis: "",
  });
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const setF = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));
  const setUF = (k: string, v: any) => setUploadForm((f) => ({ ...f, [k]: v }));

  const add = async () => {
    if (!form.naziv) return;
    await api.createDokument(predmet.id, form as any);
    setForm({ naziv: "", vrsta: "ostalo", opis: "" });
    setModal(false);
    onRefresh();
  };

  const handleUpload = async () => {
    if (!fajl) return;
    setUploading(true);
    setUploadError("");
    try {
      await api.uploadDokument(predmet.id, fajl, uploadForm);
      setFajl(null);
      setUploadForm({ naziv: "", vrsta: "ostalo", opis: "" });
      setUploadModal(false);
      onRefresh();
    } catch (e: any) {
      setUploadError(e.message);
    } finally {
      setUploading(false);
    }
  };

  const fetchBlob = async (dokId: string) => {
    const res = await apiFetch(api.getFajlUrl(predmet.id, dokId));
    if (!res.ok) throw new Error("Fajl nije dostupan");
    return {
      blob: await res.blob(),
      type: res.headers.get("Content-Type") || "",
    };
  };

  const prikaziFajl = async (d: Dokument) => {
    const { blob } = await fetchBlob(d.id);
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank");
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };

  const downloadFajl = async (d: Dokument) => {
    const { blob } = await fetchBlob(d.id);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = d.naziv;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  const del = async (dokId: string) => {
    if (!window.confirm("Brisanje dokumenta?")) return;
    await api.deleteDokument(predmet.id, dokId);
    onRefresh();
  };

  const DokVrstaSelect = ({
    value,
    onChange,
  }: {
    value: string;
    onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  }) => (
    <select value={value} onChange={onChange}>
      <option value="tuzba">Tuzba</option>
      <option value="odgovor">Odgovor na tuzbu</option>
      <option value="presuda">Presuda</option>
      <option value="rjesenje">Rjesenje</option>
      <option value="nalaz">Vjestacki nalaz</option>
      <option value="ostalo">Ostalo</option>
    </select>
  );

  return (
    <>
      <div className="card">
        <div className="card-header">
          <span className="card-title">Dokumenti</span>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setModal(true)}
            >
              + Biljeska
            </button>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => setUploadModal(true)}
            >
              Upload fajla
            </button>
          </div>
        </div>
        <div className="card-body">
          {predmet.dokumenti.length === 0 ? (
            <div className="empty">
              <div className="empty-icon">&#x1F4C2;</div>
              <p>Nema dodanih dokumenata.</p>
            </div>
          ) : (
            predmet.dokumenti.map((d) => (
              <div key={d.id} className="dok-item">
                <div className="dok-icon">{DOK_IKONE[d.vrsta] || "doc"}</div>
                <div className="dok-info">
                  <div className="dok-naziv">{d.naziv}</div>
                  <div className="dok-meta">
                    {d.vrsta} {"\u00B7"} {formatDatum(d.datumDodavanja)}
                    {d.velicina ? ` \u00B7 ${formatVelicina(d.velicina)}` : ""}
                    {d.opis ? ` \u00B7 ${d.opis}` : ""}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                  {d.putanja && (
                    <>
                      <button
                        className="btn btn-sm btn-ghost"
                        onClick={() => prikaziFajl(d)}
                        title="Otvori u novom tabu"
                      >
                        Prikazi
                      </button>
                      <button
                        className="btn btn-sm btn-ghost"
                        onClick={() => downloadFajl(d)}
                        title="Preuzmi fajl"
                      >
                        Download
                      </button>
                    </>
                  )}
                  <button
                    className="btn btn-sm btn-danger"
                    onClick={() => del(d.id)}
                  >
                    Obrisi
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {modal && (
        <div
          className="modal-overlay"
          onClick={(e) => e.target === e.currentTarget && setModal(false)}
        >
          <div className="modal">
            <div className="modal-header">
              <span className="modal-title">Nova biljeska dokumenta</span>
              <button className="btn-close" onClick={() => setModal(false)}>
                x
              </button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group full">
                  <label>Naziv *</label>
                  <input
                    placeholder="npr. Tuzba od 15.03.2025."
                    value={form.naziv}
                    onChange={(e) => setF("naziv", e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Vrsta</label>
                  <DokVrstaSelect
                    value={form.vrsta}
                    onChange={(e) => setF("vrsta", e.target.value)}
                  />
                </div>
                <div className="form-group full">
                  <label>Opis / biljeska</label>
                  <textarea
                    placeholder="Kratak opis dokumenta..."
                    value={form.opis}
                    onChange={(e) => setF("opis", e.target.value)}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setModal(false)}>
                Odustani
              </button>
              <button className="btn btn-primary" onClick={add}>
                Dodaj
              </button>
            </div>
          </div>
        </div>
      )}

      {uploadModal && (
        <div
          className="modal-overlay"
          onClick={(e) => e.target === e.currentTarget && setUploadModal(false)}
        >
          <div className="modal">
            <div className="modal-header">
              <span className="modal-title">Upload dokumenta</span>
              <button
                className="btn-close"
                onClick={() => setUploadModal(false)}
              >
                x
              </button>
            </div>
            <div className="modal-body">
              {uploadError && (
                <div
                  style={{
                    color: "var(--red)",
                    marginBottom: 16,
                    fontSize: 13,
                  }}
                >
                  {uploadError}
                </div>
              )}
              <div className="form-grid">
                <div className="form-group full">
                  <label>Fajl * (PDF, Word, slike - max 50 MB)</label>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.webp"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      setFajl(f || null);
                      if (f && !uploadForm.naziv)
                        setUF("naziv", f.name.replace(/\.[^.]+$/, ""));
                    }}
                  />
                </div>
                <div className="form-group full">
                  <label>Naziv dokumenta</label>
                  <input
                    placeholder="Ostavite prazno za naziv fajla"
                    value={uploadForm.naziv}
                    onChange={(e) => setUF("naziv", e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Vrsta</label>
                  <DokVrstaSelect
                    value={uploadForm.vrsta}
                    onChange={(e) => setUF("vrsta", e.target.value)}
                  />
                </div>
                <div className="form-group full">
                  <label>Opis / biljeska</label>
                  <textarea
                    placeholder="Kratak opis..."
                    value={uploadForm.opis}
                    onChange={(e) => setUF("opis", e.target.value)}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-ghost"
                onClick={() => setUploadModal(false)}
              >
                Odustani
              </button>
              <button
                className="btn btn-primary"
                onClick={handleUpload}
                disabled={!fajl || uploading}
              >
                {uploading ? "Uploading..." : "Spremi"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// Zadaci
const PRIORITET: Record<string, { bg: string; color: string; label: string }> =
  {
    visok: { bg: "#FEF2F2", color: "#B91C1C", label: "Visok" },
    srednji: { bg: "#FFFBEB", color: "#B45309", label: "Srednji" },
    nizak: { bg: "#F0FDF4", color: "#15803D", label: "Nizak" },
  };

const STATUS_NEXT_LABEL: Record<string, string> = {
  nije_poceto: "Nije poceto",
  u_tijeku: "U tijeku",
  zavrseno: "Zavrseno",
};

function parseJwt(token: string): { userId?: string; role?: string } {
  try {
    return JSON.parse(atob(token.split(".")[1]));
  } catch {
    return {};
  }
}

function Zadaci({
  predmet,
  onRefresh,
}: {
  predmet: Predmet;
  onRefresh: () => void;
}) {
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({
    naziv: "",
    opis: "",
    rok: "",
    zaduzenaOsoba: "",
    prioritet: "srednji",
    procesniRok: false,
  });
  const [error, setError] = useState("");
  const [members, setMembers] = useState<OfficeMember[]>([]);
  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const { userId: currentUserId, role: currentRole } = parseJwt(
    localStorage.getItem("lexsuite_token") || "",
  );
  const membersMap: Record<string, string> = Object.fromEntries(
    members.map((m) => [m.id, m.name]),
  );

  useEffect(() => {
    apiFetch("/api/office/members")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setMembers(data);
      })
      .catch(() => {});
  }, []);

  const add = async () => {
    if (!form.naziv.trim()) {
      setError("Naziv je obavezan.");
      return;
    }
    setError("");
    await api.createZadatak(predmet.id, form as any);
    setForm({
      naziv: "",
      opis: "",
      rok: "",
      zaduzenaOsoba: "",
      prioritet: "srednji",
      procesniRok: false,
    });
    setModal(false);
    onRefresh();
  };

  const changeStatus = async (zadatak: Zadatak, status: string) => {
    await api.updateZadatak(predmet.id, zadatak.id, { status });
    onRefresh();
  };

  const del = async (zadatakId: string) => {
    if (!window.confirm("Obrisati zadatak?")) return;
    await api.deleteZadatak(predmet.id, zadatakId);
    onRefresh();
  };

  const formatRok = (iso: string | null) =>
    iso ? new Date(iso).toLocaleDateString("hr-HR") : null;

  const zadaci = predmet.zadaci || [];
  const groups = [
    {
      key: "u_tijeku",
      label: "U tijeku",
      items: zadaci.filter((z) => z.status === "u_tijeku"),
    },
    {
      key: "nije_poceto",
      label: "Nije poceto",
      items: zadaci.filter((z) => z.status === "nije_poceto"),
    },
    {
      key: "zavrseno",
      label: "Zavrseno",
      items: zadaci.filter((z) => z.status === "zavrseno"),
    },
  ].filter((g) => g.items.length > 0);

  return (
    <>
      <div className="card">
        <div className="card-header">
          <span className="card-title">Zadaci</span>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => setModal(true)}
          >
            + Novi zadatak
          </button>
        </div>
        <div className="card-body">
          {zadaci.length === 0 ? (
            <div className="empty">
              <div className="empty-icon">{"\u2713"}</div>
              <p>Nema zadataka za ovaj predmet.</p>
            </div>
          ) : (
            groups.map((g, gi) => (
              <div
                key={g.key}
                style={{ marginBottom: gi < groups.length - 1 ? 28 : 0 }}
              >
                <div
                  style={{
                    fontSize: 11,
                    textTransform: "uppercase",
                    letterSpacing: ".8px",
                    color: "var(--ink-3)",
                    fontWeight: 600,
                    marginBottom: 10,
                  }}
                >
                  {g.label}{" "}
                  <span style={{ fontWeight: 400 }}>
                    {"\u00B7"} {g.items.length}
                  </span>
                </div>
                {g.items.map((z, i) => {
                  const pr = PRIORITET[z.prioritet] || PRIORITET.srednji;
                  const isZavrseno = z.status === "zavrseno";
                  const canEdit =
                    currentRole === "admin" ||
                    currentUserId === z.zaduzenaOsoba;
                  return (
                    <div
                      key={z.id}
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 12,
                        padding: "12px 0",
                        borderBottom:
                          i < g.items.length - 1
                            ? "1px solid var(--border)"
                            : "none",
                        opacity: isZavrseno ? 0.5 : 1,
                      }}
                    >
                      <div
                        style={{
                          width: 3,
                          borderRadius: 2,
                          background: pr.color,
                          alignSelf: "stretch",
                          flexShrink: 0,
                          minHeight: 20,
                        }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontWeight: 500,
                            fontSize: 14,
                            textDecoration: isZavrseno
                              ? "line-through"
                              : "none",
                          }}
                        >
                          {z.naziv}
                        </div>
                        {z.opis && (
                          <div
                            style={{
                              fontSize: 13,
                              color: "var(--ink-3)",
                              marginTop: 2,
                            }}
                          >
                            {z.opis}
                          </div>
                        )}
                        <div
                          style={{
                            display: "flex",
                            gap: 8,
                            marginTop: 6,
                            flexWrap: "wrap",
                            alignItems: "center",
                          }}
                        >
                          <span
                            style={{
                              fontSize: 11,
                              background: pr.bg,
                              color: pr.color,
                              borderRadius: 4,
                              padding: "2px 7px",
                              fontWeight: 500,
                            }}
                          >
                            {pr.label}
                          </span>
                          {z.rok && (
                            <span
                              style={{ fontSize: 12, color: "var(--ink-3)" }}
                            >
                              {formatRok(z.rok)}
                            </span>
                          )}
                          {z.zaduzenaOsoba && (
                            <span
                              style={{ fontSize: 12, color: "var(--ink-3)" }}
                            >
                              {membersMap[z.zaduzenaOsoba] || z.zaduzenaOsoba}
                            </span>
                          )}
                        </div>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          gap: 6,
                          flexShrink: 0,
                          alignItems: "center",
                        }}
                      >
                        <select
                          value={z.status}
                          onChange={(e) => changeStatus(z, e.target.value)}
                          disabled={!canEdit}
                          style={{
                            fontSize: 12,
                            padding: "5px 8px",
                            border: "1px solid var(--border)",
                            borderRadius: 4,
                            background: canEdit
                              ? "var(--surface)"
                              : "var(--surface-3)",
                            cursor: canEdit ? "pointer" : "not-allowed",
                            color: canEdit ? "var(--ink-2)" : "var(--ink-4)",
                            opacity: canEdit ? 1 : 0.6,
                          }}
                        >
                          {Object.entries(STATUS_NEXT_LABEL).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                        </select>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => del(z.id)}
                        >
                          x
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>
      </div>

      {modal && (
        <div
          className="modal-overlay"
          onClick={(e) => e.target === e.currentTarget && setModal(false)}
        >
          <div className="modal">
            <div className="modal-header">
              <span className="modal-title">Novi zadatak</span>
              <button
                className="btn-close"
                onClick={() => {
                  setModal(false);
                  setError("");
                }}
              >
                x
              </button>
            </div>
            <div className="modal-body">
              {error && (
                <div
                  style={{
                    color: "var(--red)",
                    marginBottom: 16,
                    fontSize: 13,
                  }}
                >
                  {error}
                </div>
              )}
              <div className="form-grid">
                <div className="form-group full">
                  <label>Naziv zadatka *</label>
                  <input
                    placeholder="Sto treba napraviti..."
                    value={form.naziv}
                    onChange={(e) => set("naziv", e.target.value)}
                    autoFocus
                  />
                </div>
                <div className="form-group full">
                  <label>Opis / napomena</label>
                  <textarea
                    placeholder="Detalji, upute, napomene..."
                    value={form.opis}
                    onChange={(e) => set("opis", e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Rok (opcionalno)</label>
                  <input
                    type="date"
                    value={form.rok}
                    onChange={(e) => set("rok", e.target.value)}
                  />
                </div>
                <div
                  className="form-group"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    paddingTop: 22,
                  }}
                >
                  <span
                    style={{ display: "flex", alignItems: "center", gap: 8 }}
                  >
                    <input
                      type="checkbox"
                      id="dodaj-rokovnik-chk"
                      checked={form.procesniRok}
                      disabled={!form.rok}
                      onChange={(e) => set("procesniRok", e.target.checked)}
                      style={{
                        width: 16,
                        height: 16,
                        cursor: form.rok ? "pointer" : "not-allowed",
                      }}
                    />
                    <label
                      htmlFor="dodaj-rokovnik-chk"
                      style={{
                        fontWeight: 400,
                        fontSize: 13,
                        cursor: form.rok ? "pointer" : "not-allowed",
                        marginBottom: 0,
                        color: form.rok ? "var(--ink)" : "var(--ink-3)",
                      }}
                    >
                      Procesni rok (prikazi u rokovniku)
                    </label>
                  </span>
                </div>
                <div className="form-group">
                  <label>Zaduzena osoba</label>
                  <select
                    value={form.zaduzenaOsoba}
                    onChange={(e) => set("zaduzenaOsoba", e.target.value)}
                  >
                    <option value="">-- Nije dodijeljeno --</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Prioritet</label>
                  <select
                    value={form.prioritet}
                    onChange={(e) => set("prioritet", e.target.value)}
                  >
                    <option value="visok">Visok</option>
                    <option value="srednji">Srednji</option>
                    <option value="nizak">Nizak</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-ghost"
                onClick={() => {
                  setModal(false);
                  setError("");
                }}
              >
                Odustani
              </button>
              <button className="btn btn-primary" onClick={add}>
                Dodaj zadatak
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// Tijek
function Tijek({
  predmet,
  onRefresh,
}: {
  predmet: Predmet;
  onRefresh: () => void;
}) {
  const [form, setForm] = useState({ datum: "", tekst: "" });
  const [loading, setLoading] = useState(false);
  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const add = async () => {
    if (!form.datum || !form.tekst.trim()) return;
    setLoading(true);
    await api.createTijek(predmet.id, form);
    setForm({ datum: "", tekst: "" });
    setLoading(false);
    onRefresh();
  };

  const del = async (unosId: string) => {
    if (!window.confirm("Obrisati ovaj unos?")) return;
    await api.deleteTijek(predmet.id, unosId);
    onRefresh();
  };

  const sorted = [...(predmet.tijek || [])].sort(
    (a, b) => new Date(a.datum).getTime() - new Date(b.datum).getTime(),
  );

  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">Tijek predmeta</span>
      </div>
      <div className="card-body">
        <div
          style={{
            display: "flex",
            gap: 10,
            marginBottom: 28,
            alignItems: "flex-start",
            background: "var(--surface-2)",
            padding: 16,
            borderRadius: 6,
          }}
        >
          <input
            type="date"
            value={form.datum}
            onChange={(e) => set("datum", e.target.value)}
            style={{ width: 160, flexShrink: 0 }}
          />
          <input
            placeholder="Upisi sto se dogodilo, npr. Podnesena tuzba..."
            value={form.tekst}
            onChange={(e) => set("tekst", e.target.value)}
            style={{ flex: 1 }}
            onKeyDown={(e) => e.key === "Enter" && add()}
          />
          <button
            className="btn btn-primary"
            onClick={add}
            disabled={loading || !form.datum || !form.tekst.trim()}
          >
            + Dodaj
          </button>
        </div>
        {sorted.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">&#x1F4DC;</div>
            <p>Nema unosa. Dodaj prvi dogadjaj u tijeku predmeta.</p>
          </div>
        ) : (
          <div style={{ position: "relative", paddingLeft: 28 }}>
            <div
              style={{
                position: "absolute",
                left: 7,
                top: 8,
                bottom: 8,
                width: 2,
                background: "var(--border)",
              }}
            />
            {sorted.map((u, i) => {
              const d = new Date(u.datum);
              const jeZadnji = i === sorted.length - 1;
              return (
                <div
                  key={u.id}
                  style={{
                    position: "relative",
                    marginBottom: jeZadnji ? 0 : 24,
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      left: -24,
                      top: 4,
                      width: 12,
                      height: 12,
                      borderRadius: "50%",
                      background: jeZadnji ? "var(--gold)" : "var(--border)",
                      border: `2px solid ${jeZadnji ? "var(--gold)" : "var(--ink-3)"}`,
                    }}
                  />
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      gap: 12,
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontSize: 12,
                          color: "var(--ink-3)",
                          fontWeight: 500,
                          marginBottom: 3,
                        }}
                      >
                        {d.toLocaleDateString("hr-HR", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </div>
                      <div
                        style={{
                          fontSize: 15,
                          color: "var(--ink)",
                          lineHeight: 1.5,
                        }}
                      >
                        {u.tekst}
                      </div>
                    </div>
                    <button
                      className="btn btn-sm btn-danger"
                      style={{ flexShrink: 0 }}
                      onClick={() => del(u.id)}
                    >
                      x
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// Troskovnik
function Troskovnik({
  predmet,
  onRefresh,
}: {
  predmet: Predmet;
  onRefresh: () => void;
}) {
  const [modal, setModal] = useState(false);

  const stavke = predmet.troskovnikStavke || [];

  const handleSave = async (data: CreateStavkaRequest) => {
    await api.createStavka(predmet.id, data);
    setModal(false);
    onRefresh();
  };

  const del = async (stavkaId: string) => {
    if (!window.confirm("Obrisati stavku?")) return;
    await api.deleteStavka(predmet.id, stavkaId);
    onRefresh();
  };

  const fmtEur = (n: number) =>
    n.toLocaleString("hr-HR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) + " EUR";
  const fmtD = (iso: string) => new Date(iso).toLocaleDateString("hr-HR");

  const ukupnoBezPdv = stavke.reduce((s, st) => s + st.iznos, 0);
  const pdvIznos = stavke
    .filter((s) => s.pdv)
    .reduce((s, st) => s + st.iznos * 0.25, 0);
  const sveukupno = ukupnoBezPdv + pdvIznos;

  return (
    <>
      <div className="card">
        <div className="card-header">
          <span className="card-title">Troskovnik</span>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => setModal(true)}
            >
              + Dodaj stavku
            </button>
          </div>
        </div>
        <div className="card-body">
          {stavke.length === 0 ? (
            <div className="empty">
              <div className="empty-icon">EUR</div>
              <p>Nema stavki u troskovniku.</p>
            </div>
          ) : (
            <>
              <table className="table">
                <thead>
                  <tr>
                    <th style={{ width: 32, textAlign: "right" }}>Rb.</th>
                    <th style={{ width: 100 }}>Datum</th>
                    <th>Opis radnje</th>
                    <th style={{ textAlign: "right", width: 140 }}>
                      Iznos (EUR)
                    </th>
                    <th style={{ textAlign: "center", width: 60 }}>PDV</th>
                    <th style={{ width: 40 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {stavke.map((s, i) => (
                    <tr key={s.id}>
                      <td
                        style={{
                          textAlign: "right",
                          color: "var(--ink-4)",
                          fontSize: 12,
                        }}
                      >
                        {i + 1}.
                      </td>
                      <td
                        style={{
                          fontSize: 13,
                          color: "var(--ink-2)",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {fmtD(s.datum)}
                      </td>
                      <td>
                        <div style={{ fontSize: 13, fontWeight: 500 }}>
                          {s.opis}
                        </div>
                        {s.napomena && (
                          <div
                            style={{
                              fontSize: 12,
                              color: "var(--ink-3)",
                              marginTop: 2,
                            }}
                          >
                            {s.napomena}
                          </div>
                        )}
                      </td>
                      <td
                        style={{
                          textAlign: "right",
                          fontVariantNumeric: "tabular-nums",
                          fontSize: 13,
                          fontWeight: 500,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {fmtEur(s.iznos)}
                      </td>
                      <td style={{ textAlign: "center" }}>
                        {s.pdv ? (
                          <span
                            style={{
                              fontSize: 11,
                              background: "#FFFBEB",
                              color: "#B45309",
                              borderRadius: 4,
                              padding: "2px 7px",
                              fontWeight: 500,
                            }}
                          >
                            Da
                          </span>
                        ) : (
                          <span style={{ fontSize: 12, color: "var(--ink-4)" }}>
                            {"\u2013"}
                          </span>
                        )}
                      </td>
                      <td>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => del(s.id)}
                        >
                          x
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  marginTop: 16,
                }}
              >
                <div
                  style={{
                    minWidth: 280,
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "10px 16px",
                      borderBottom: "1px solid var(--border)",
                      fontSize: 13,
                    }}
                  >
                    <span style={{ color: "var(--ink-2)" }}>
                      Ukupno bez PDV-a
                    </span>
                    <span style={{ fontVariantNumeric: "tabular-nums" }}>
                      {fmtEur(ukupnoBezPdv)}
                    </span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "10px 16px",
                      borderBottom: "1px solid var(--border)",
                      fontSize: 13,
                    }}
                  >
                    <span style={{ color: "var(--ink-2)" }}>PDV (25%)</span>
                    <span style={{ fontVariantNumeric: "tabular-nums" }}>
                      {fmtEur(pdvIznos)}
                    </span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "12px 16px",
                      background: "var(--surface-3)",
                      fontSize: 14,
                      fontWeight: 600,
                    }}
                  >
                    <span>Sveukupno</span>
                    <span style={{ fontVariantNumeric: "tabular-nums" }}>
                      {fmtEur(sveukupno)}
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {modal && (
        <ReceiptModal onSave={handleSave} onClose={() => setModal(false)} />
      )}
    </>
  );
}

// Main export
interface PredmetPageProps {
  predmetId: string;
  onBack: () => void;
  onSelectKlijent: (id: string) => void;
}

export default function PredmetPage({
  predmetId,
  onBack,
  onSelectKlijent,
}: PredmetPageProps) {
  const [predmet, setPredmet] = useState<Predmet | null>(null);
  const [tab, setTab] = useState("naslovnica");

  const load = () => api.getPredmet(predmetId).then(setPredmet);
  useEffect(() => {
    load();
  }, [predmetId]);

  if (!predmet)
    return (
      <div style={{ padding: 40, color: "var(--ink-3)" }}>Ucitavanje...</div>
    );

  const isSporni = predmet.vrsta === "SPORNI";

  const handleUpdate = async (data: Record<string, any>) => {
    await api.updatePredmet(predmet.id, data as any);
    load();
  };

  return (
    <div>
      <button className="back-btn" onClick={onBack}>
        &larr; Svi predmeti
      </button>

      <div className="predmet-header">
        <div className="predmet-oznaka">{predmet.oznaka}</div>
        {predmet.nazivPredmeta && (
          <div
            style={{
              fontSize: 14,
              color: "rgba(255,255,255,.7)",
              marginBottom: 6,
              fontStyle: "italic",
            }}
          >
            {predmet.nazivPredmeta}
          </div>
        )}
        <div className="predmet-stranke">
          {isSporni ? (
            (() => {
              const { lijevo, desno } = getStrankeOrder(predmet);
              const roleStyle = {
                color: "rgba(255,255,255,.5)",
                margin: "0 6px",
                fontSize: 13,
                fontWeight: 400 as const,
              };
              return (
                <>
                  <strong>{lijevo.ime || "\u2014"}</strong>
                  {lijevo.uloga && (
                    <span style={roleStyle}>
                      {"\u00B7"} {lijevo.uloga}
                    </span>
                  )}
                  {desno.ime && (
                    <>
                      <span
                        style={{
                          color: "rgba(255,255,255,.4)",
                          margin: "0 10px",
                        }}
                      >
                        c/a
                      </span>
                      <strong>{desno.ime}</strong>
                      {desno.uloga && (
                        <span style={roleStyle}>
                          {"\u00B7"} {desno.uloga}
                        </span>
                      )}
                    </>
                  )}
                </>
              );
            })()
          ) : (
            <strong>{predmet.stranka?.ime}</strong>
          )}
        </div>
        <div className="predmet-meta">
          {isSporni && predmet.poslovniBroj && (
            <div className="predmet-meta-item">
              Posl. broj<span>{predmet.poslovniBroj}</span>
            </div>
          )}
          {predmet.klijent && (
            <div className="predmet-meta-item">
              {predmet.ulogaKlijenta || "Klijent"}
              <span>
                <button
                  onClick={() => onSelectKlijent?.(predmet.klijent!.id)}
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--gold)",
                    cursor: "pointer",
                    fontSize: "inherit",
                    fontWeight: 600,
                    padding: 0,
                    textDecoration: "underline",
                  }}
                >
                  {predmet.klijent.naziv}
                </button>
              </span>
            </div>
          )}
          {isSporni && predmet.sud && (
            <div className="predmet-meta-item">
              Sud<span>{predmet.sud}</span>
            </div>
          )}
          {isSporni && predmet.sudac && (
            <div className="predmet-meta-item">
              Sudac<span>{predmet.sudac}</span>
            </div>
          )}
          {isSporni && predmet.vps && (
            <div className="predmet-meta-item">
              VPS<span>{predmet.vps}</span>
            </div>
          )}
          <div className="predmet-meta-item">
            Otvoreno<span>{formatDatum(predmet.datumOtvaranja)}</span>
          </div>
          <div className="predmet-meta-item">
            Status
            <span style={{ textTransform: "capitalize" }}>
              {predmet.status}
            </span>
          </div>
        </div>
      </div>

      <div className="tabs">
        {(
          [
            ["naslovnica", "Naslovnica"],
            ["rokovnik", "Rokovnik"],
            ["zadaci", "Zadaci"],
            ["dokumenti", "Dokumenti"],
            ["tijek", "Tijek"],
            ["troskovnik", "Troskovnik"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            className={`tab-btn${tab === k ? " active" : ""}`}
            onClick={() => setTab(k)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "naslovnica" && (
        <Naslovnica
          predmet={predmet}
          onUpdate={handleUpdate}
          onSelectKlijent={onSelectKlijent}
        />
      )}
      {tab === "rokovnik" && <Rokovnik predmet={predmet} onRefresh={load} />}
      {tab === "zadaci" && <Zadaci predmet={predmet} onRefresh={load} />}
      {tab === "dokumenti" && <Dokumenti predmet={predmet} onRefresh={load} />}
      {tab === "tijek" && <Tijek predmet={predmet} onRefresh={load} />}
      {tab === "troskovnik" && (
        <Troskovnik predmet={predmet} onRefresh={load} />
      )}
    </div>
  );
}
