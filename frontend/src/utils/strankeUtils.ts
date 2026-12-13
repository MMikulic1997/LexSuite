import type { Predmet, UlogaStranke } from "@lexsuite/shared";

// Maps each uloga to the opposing party's uloga
const OPPOSITE_ULOGA: Record<string, string> = {
  "Tužitelj":     "Tuženik",
  "Tuženik":      "Tužitelj",
  "Ovrhovoditelj":"Ovršenik",
  "Ovršenik":     "Ovrhovoditelj",
};

export interface StrankaDisplay {
  ime: string;
  oib: string;
  uloga: string;
  isKlijent: boolean;
}

export interface StrankeOrder {
  lijevo: StrankaDisplay;
  desno: StrankaDisplay;
}

interface PredmetLike {
  stranka?: { ime?: string; oib?: string; uloga?: UlogaStranke | string };
  protustranka?: { ime?: string; oib?: string };
  stranaUmjesaca?: string;
}

/**
 * Returns { lijevo, desno } where each is { ime, oib, uloga, isKlijent }
 * Legal order: Tuzitelj/Ovrhovoditelj always LEFT; Tuzenik/Ovrsenik always RIGHT.
 * Umjesac: position determined by stranaUmjesaca ("tuzenik" -> right, otherwise left).
 */
export function getStrankeOrder(predmet: PredmetLike): StrankeOrder {
  const uloga        = predmet.stranka?.uloga || "Ostalo";
  const oppositeUloga = OPPOSITE_ULOGA[uloga] || "";

  const stranka: StrankaDisplay    = { ime: predmet.stranka?.ime || "",    oib: predmet.stranka?.oib || "",    uloga,         isKlijent: true  };
  const protustr: StrankaDisplay   = { ime: predmet.protustranka?.ime || "", oib: predmet.protustranka?.oib || "", uloga: oppositeUloga, isKlijent: false };

  const klijentDesno =
    uloga === "Tuženik" ||
    uloga === "Ovršenik" ||
    (uloga === "Umješač" && predmet.stranaUmjesaca === "tuzenik");

  return klijentDesno
    ? { lijevo: protustr, desno: stranka }
    : { lijevo: stranka,  desno: protustr };
}
