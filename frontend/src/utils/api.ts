import { apiFetch } from "../api";
import type {
  Predmet,
  Rok,
  Klijent,
  KlijentPregled,
  PregledResponse,
  CreatePredmetRequest,
  UpdatePredmetRequest,
  CreateRokRequest,
  CreateDokumentRequest,
  CreateTijekRequest,
  CreateZadatakRequest,
  CreateStavkaRequest,
  CreateKlijentRequest,
  Dokument,
} from "@lexsuite/shared";

const BASE = "/api";

function getToken(): string | null {
  return localStorage.getItem("lexsuite_token");
}

function handleUnauthorized(): void {
  localStorage.removeItem("lexsuite_token");
  window.location.reload();
}

async function req<T = unknown>(method: string, path: string, body?: unknown): Promise<T> {
  const token = getToken();
  if (!token) {
    handleUnauthorized();
    return undefined as unknown as T;
  }

  const res = await apiFetch(BASE + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401) {
    handleUnauthorized();
    return undefined as unknown as T;
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Greška na serveru");
  }
  return res.json() as Promise<T>;
}

export const api = {
  // Pregled
  getPregled: (): Promise<PregledResponse> => req("GET", "/pregled"),

  // Predmeti
  getPredmeti: (): Promise<Predmet[]> => req("GET", "/predmeti"),
  getPredmet: (id: string): Promise<Predmet> => req("GET", `/predmeti/${id}`),
  createPredmet: (data: CreatePredmetRequest): Promise<Predmet> => req("POST", "/predmeti", data),
  updatePredmet: (id: string, data: UpdatePredmetRequest): Promise<Predmet> => req("PATCH", `/predmeti/${id}`, data),
  deletePredmet: (id: string): Promise<void> => req("DELETE", `/predmeti/${id}`),

  // Rokovi
  getRokovi: (): Promise<Rok[]> => req("GET", "/rokovi"),
  createRok: (predmetId: string, data: CreateRokRequest): Promise<Rok> => req("POST", `/predmeti/${predmetId}/rokovi`, data),
  updateRok: (predmetId: string, rokId: string, data: Partial<Rok>): Promise<Rok> => req("PATCH", `/predmeti/${predmetId}/rokovi/${rokId}`, data),
  deleteRok: (predmetId: string, rokId: string): Promise<void> => req("DELETE", `/predmeti/${predmetId}/rokovi/${rokId}`),

  // Tijek
  createTijek: (predmetId: string, data: CreateTijekRequest): Promise<unknown> => req("POST", `/predmeti/${predmetId}/tijek`, data),
  deleteTijek: (predmetId: string, unosId: string): Promise<void> => req("DELETE", `/predmeti/${predmetId}/tijek/${unosId}`),

  // Dokumenti
  createDokument: (predmetId: string, data: CreateDokumentRequest): Promise<Dokument> => req("POST", `/predmeti/${predmetId}/dokumenti`, data),
  deleteDokument: (predmetId: string, dokId: string): Promise<void> => req("DELETE", `/predmeti/${predmetId}/dokumenti/${dokId}`),

  uploadDokument: async (predmetId: string, fajl: File, meta: { naziv?: string; vrsta?: string; opis?: string } = {}): Promise<Dokument | undefined> => {
    const token = getToken();
    if (!token) { handleUnauthorized(); return; }

    const fd = new FormData();
    fd.append("fajl", fajl);
    if (meta.naziv) fd.append("naziv", meta.naziv);
    if (meta.vrsta) fd.append("vrsta", meta.vrsta);
    if (meta.opis)  fd.append("opis",  meta.opis);

    const res = await apiFetch(`${BASE}/predmeti/${predmetId}/dokumenti/upload`, {
      method: "POST",
      headers: { "Authorization": `Bearer ${token}` },
      body: fd,
    });

    if (res.status === 401) { handleUnauthorized(); return; }
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Greška pri uploadu");
    }
    return res.json() as Promise<Dokument>;
  },

  getFajlUrl: (predmetId: string, dokId: string): string => `${BASE}/predmeti/${predmetId}/dokumenti/${dokId}/fajl`,

  // Zadaci
  createZadatak:  (predmetId: string, data: CreateZadatakRequest): Promise<unknown> => req("POST",   `/predmeti/${predmetId}/zadaci`, data),
  updateZadatak:  (predmetId: string, zadatakId: string, data: Record<string, unknown>): Promise<unknown> => req("PATCH",  `/predmeti/${predmetId}/zadaci/${zadatakId}`, data),
  deleteZadatak:  (predmetId: string, zadatakId: string): Promise<void> => req("DELETE", `/predmeti/${predmetId}/zadaci/${zadatakId}`),

  // Troskovnik
  createStavka:   (predmetId: string, data: CreateStavkaRequest): Promise<unknown> => req("POST",   `/predmeti/${predmetId}/troskovnik`, data),
  deleteStavka:   (predmetId: string, stavkaId: string): Promise<void> => req("DELETE", `/predmeti/${predmetId}/troskovnik/${stavkaId}`),

  // Klijenti
  getKlijenti:          (): Promise<Klijent[]> => req("GET",    "/klijenti"),
  getKlijentiPregled:   (): Promise<KlijentPregled[]> => req("GET",    "/klijenti/pregled"),
  getPredmetiByKlijent: (id: string): Promise<Predmet[]> => req("GET",    `/klijenti/${id}/predmeti`),
  getKlijent:     (id: string): Promise<Klijent> => req("GET",    `/klijenti/${id}`),
  createKlijent:  (data: CreateKlijentRequest): Promise<Klijent> => req("POST",   "/klijenti", data),
  updateKlijent:  (id: string, data: Partial<Klijent>): Promise<Klijent> => req("PATCH",  `/klijenti/${id}`, data),
  deleteKlijent:  (id: string): Promise<void> => req("DELETE", `/klijenti/${id}`),
};
