// ── Enum-like Union Types ────────────────────────────────────────────────────

export type VrstaPredmeta = "SPORNI" | "NESPORNI";
export type StatusPredmeta = "aktivan" | "zatvoren" | "mirovanje";
export type VrstaRoka = "rociste" | "sastanak" | "ostalo" | "procesni";
export type PrioritetZadatka = "visok" | "srednji" | "nizak";
export type StatusZadatka = "nije_poceto" | "u_tijeku" | "zavrseno";
export type UserRole = "superadmin" | "admin" | "odvjetnik" | "vjezbenik" | "administracija";
export type TipKlijenta = "fizicka" | "pravna";
export type VrstaDokumenta = "tuzba" | "odgovor" | "presuda" | "rjesenje" | "nalaz" | "ostalo";
export type UlogaStranke = "Tužitelj" | "Tuženik" | "Umješač" | "Ovršenik" | "Ovrhovoditelj" | "Ostalo";
export type StranaUmjesaca = "tuzitelj" | "tuzenik";

// ── Entity Types ─────────────────────────────────────────────────────────────

export interface Stranka {
  ime: string;
  oib: string;
  uloga?: UlogaStranke;
}

export interface Predmet {
  id: string;
  oznaka: string;
  vrsta: VrstaPredmeta;
  nazivPredmeta: string;
  stranka: Stranka;
  protustranka?: Stranka;
  stranaUmjesaca?: StranaUmjesaca;
  poslovniBroj: string;
  vps: string;
  klijentId: string | null;
  klijent?: { id: string; naziv: string };
  ulogaKlijenta: string;
  sud: string;
  sudac: string;
  opis: string;
  status: StatusPredmeta;
  datumOtvaranja: string;
  rokovi: Rok[];
  dokumenti: Dokument[];
  tijek: TijekUnos[];
  zadaci: Zadatak[];
  troskovnikStavke: StavkaTroskovnika[];
}

export interface Rok {
  id: string;
  naziv: string;
  datum: string;
  vrijeme: string;
  lokacija: string;
  sudacRoka: string;
  dvorana: string;
  napomena: string;
  dovrseno: boolean;
  vrstaRoka: VrstaRoka;
  zaduzenaOsoba: string;
  source?: "rok" | "zadatak";
  predmet?: {
    id: string;
    oznaka: string;
    strankaIme: string;
    strankaUloga: string;
    protustrankaIme: string;
    stranaUmjesaca: string;
  };
}

export interface Dokument {
  id: string;
  naziv: string;
  vrsta: VrstaDokumenta;
  opis: string;
  datumDodavanja: string;
  putanja: string;
  velicina: number;
  mimeTip: string;
}

export interface Zadatak {
  id: string;
  naziv: string;
  opis: string;
  rok: string | null;
  zaduzenaOsoba: string;
  prioritet: PrioritetZadatka;
  status: StatusZadatka;
  procesniRok: boolean;
  createdAt: string;
}

export interface TijekUnos {
  id: string;
  datum: string;
  tekst: string;
  createdAt: string;
}

export interface StavkaTroskovnika {
  id: string;
  opis: string;
  datum: string;
  iznos: number;
  pdv: boolean;
  napomena: string;
  createdAt: string;
}

export interface Klijent {
  id: string;
  naziv: string;
  oib: string;
  tip: TipKlijenta;
  email: string;
  telefon: string;
  adresa: string;
  biljeske: string;
  createdAt: string;
}

export interface KlijentPregled extends Klijent {
  predmeti: { id: string; oznaka: string; vrsta: string; status: string }[];
  sljedeciRok?: { datum: string; naziv: string };
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  isOwner: boolean;
  createdAt: string;
}

export interface OfficeMember {
  id: string;
  name: string;
}

export interface JwtPayload {
  userId: string;
  email: string;
  role: UserRole;
  officeId: string;
}

// ── API Request Types ────────────────────────────────────────────────────────

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  imeUreda: string;
  email: string;
  password: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface CreatePredmetRequest {
  vrsta: VrstaPredmeta;
  nazivPredmeta: string;
  oznaka?: string;
  oznakaPrefix?: string;
  stranka: { ime: string; oib: string; uloga: string };
  protustranka?: { ime: string; oib: string };
  ulogaKlijenta?: string;
  stranaUmjesaca?: StranaUmjesaca;
  poslovniBroj?: string;
  sud?: string;
  sudac?: string;
  vps?: string;
  opis?: string;
  klijentId?: string;
}

export interface UpdatePredmetRequest {
  nazivPredmeta?: string;
  poslovniBroj?: string;
  vps?: string;
  klijentId?: string | null;
  sud?: string;
  sudac?: string;
  opis?: string;
  status?: StatusPredmeta;
  ulogaKlijenta?: string;
  stranaUmjesaca?: StranaUmjesaca;
}

export interface CreateRokRequest {
  naziv: string;
  datum: string;
  napomena?: string;
  vrstaRoka?: VrstaRoka;
  vrijeme?: string;
  lokacija?: string;
  sudacRoka?: string;
  dvorana?: string;
  zaduzenaOsoba?: string;
}

export interface CreateDokumentRequest {
  naziv: string;
  vrsta?: VrstaDokumenta;
  opis?: string;
}

export interface CreateTijekRequest {
  datum: string;
  tekst: string;
}

export interface CreateZadatakRequest {
  naziv: string;
  opis?: string;
  rok?: string;
  zaduzenaOsoba?: string;
  prioritet?: PrioritetZadatka;
  procesniRok?: boolean;
}

export interface CreateStavkaRequest {
  opis: string;
  datum: string;
  iznos: number;
  pdv?: boolean;
  napomena?: string;
}

export interface CreateKlijentRequest {
  naziv: string;
  oib?: string;
  tip?: TipKlijenta;
  email?: string;
  telefon?: string;
  adresa?: string;
  biljeske?: string;
}

// ── API Response Types ───────────────────────────────────────────────────────

export interface AuthResponse {
  token: string;
}

export interface PregledResponse {
  brKlijenata: number;
  brPredmeta: number;
  brAktivnih: number;
  brRokovaTjedan: number;
  tjedan: PregledTjedanItem[];
}

export interface PregledTjedanItem {
  tip: "rok" | "zadatak";
  datum: string;
  naziv: string;
  predmetId: string;
  predmetOznaka: string;
  meta: string;
}

export interface ErrorResponse {
  error: string;
}
