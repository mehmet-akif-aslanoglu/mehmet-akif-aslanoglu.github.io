// Berechnet drei synthetische Rhythmen, ohne Zugriff auf die Seite.
// Normal kommt unverändert aus ekg.ts, Vorhofflimmern und Extrasystole kommen hier dazu.

import { schlagabstand, spannung } from './ekg.ts';

export type Rhythmus = 'normal' | 'vorhofflimmern' | 'extrasystole';

// Wie in ekg.ts: Jede Welle ist eine Gaußkurve, Zeiten in Sekunden ab der R-Zacke.
interface Welle {
  hoehe: number; // Ausschlag in Millivolt
  mitte: number; // Abstand zur R-Zacke
  breite: number; // Standardabweichung
  dehnbar: boolean; // rückt bei schnellerem Puls zusammen
}

// Q, R, S und T haben dieselben Werte wie in ekg.ts.
const OHNE_P: Welle[] = [
  { hoehe: -0.1, mitte: -0.028, breite: 0.008, dehnbar: false },
  { hoehe: 1.2, mitte: 0, breite: 0.01, dehnbar: false },
  { hoehe: -0.25, mitte: 0.028, breite: 0.009, dehnbar: false },
  { hoehe: 0.3, mitte: 0.235, breite: 0.04, dehnbar: true },
];

const MIT_P: Welle[] = [{ hoehe: 0.15, mitte: -0.155, breite: 0.022, dehnbar: false }, ...OHNE_P];

// Breiter Schlag aus der Herzkammer: keine P-Welle, die T-Welle zeigt nach unten.
const EXTRASCHLAG: Welle[] = [
  { hoehe: 1.5, mitte: 0, breite: 0.022, dehnbar: false },
  { hoehe: 0.9, mitte: 0.045, breite: 0.018, dehnbar: false },
  { hoehe: -0.15, mitte: 0.2, breite: 0.05, dehnbar: true },
  { hoehe: -0.35, mitte: 0.31, breite: 0.05, dehnbar: true },
];

const RUHEFREQUENZ = 72;

// Vorhofflimmern
const STREUUNG = 0.35; // Ein Abstand ist bis zu 35 % kürzer oder länger als der mittlere.
const FLIMMERWELLEN = [
  { hoehe: 0.02, proSekunde: 5.5 },
  { hoehe: 0.016, proSekunde: 7.1 },
  { hoehe: 0.012, proSekunde: 8.9 },
];
const RUHE_UM_R = 0.02; // An der R-Zacke ist das Flimmern null, damit dort jeder Wechsel ohne Sprung geht.

// Extrasystole
const VORZEITIG = 0.7; // Anteil des normalen Abstands, nach dem der Extraschlag kommt
const WENIGSTE_NORMALE = 3; // normale Schläge zwischen zwei Extraschlägen
const MEISTE_NORMALE = 6;

/** Ein Stück der Kurve, von einer R-Zacke bis zur nächsten. */
export interface Schlag {
  rhythmus: Rhythmus;
  herzfrequenz: number;
  abstand: number; // Sekunden bis zur nächsten R-Zacke
  anfang: Welle[]; // der Schlag, mit dem das Stück beginnt
  ende: Welle[]; // der Schlag, mit dem es endet
  phasen: number[]; // wo die Flimmerwellen beginnen, nur bei Vorhofflimmern
  nochNormale: number; // normale Schläge bis zum Extraschlag, nur bei Extrasystole
}

function normalerSchlag(rhythmus: Rhythmus, herzfrequenz: number, nochNormale = 0): Schlag {
  const abstand = schlagabstand(herzfrequenz);
  return { rhythmus, herzfrequenz, abstand, anfang: MIT_P, ende: MIT_P, phasen: [], nochNormale };
}

function flimmerSchlag(herzfrequenz: number): Schlag {
  const abweichung = (Math.random() * 2 - 1) * STREUUNG;
  return {
    ...normalerSchlag('vorhofflimmern', herzfrequenz),
    abstand: schlagabstand(herzfrequenz) * (1 + abweichung),
    anfang: OHNE_P,
    ende: OHNE_P,
    phasen: FLIMMERWELLEN.map(() => Math.random() * 2 * Math.PI),
  };
}

function schlagVorExtraschlag(herzfrequenz: number): Schlag {
  return {
    ...normalerSchlag('extrasystole', herzfrequenz),
    abstand: schlagabstand(herzfrequenz) * VORZEITIG,
    ende: EXTRASCHLAG,
  };
}

/** Der nächste normale Schlag kommt genau dann, wann er auch ohne Extraschlag gekommen wäre. */
function pauseNachExtraschlag(herzfrequenz: number): Schlag {
  const auswahl = MEISTE_NORMALE - WENIGSTE_NORMALE + 1;
  const nochNormale = WENIGSTE_NORMALE + Math.floor(Math.random() * auswahl);
  return {
    ...normalerSchlag('extrasystole', herzfrequenz, nochNormale),
    abstand: schlagabstand(herzfrequenz) * (2 - VORZEITIG),
    anfang: EXTRASCHLAG,
  };
}

/** Der erste Schlag nach dem Einschalten eines Rhythmus. */
export function ersterSchlag(rhythmus: Rhythmus, herzfrequenz: number): Schlag {
  if (rhythmus === 'vorhofflimmern') {
    return flimmerSchlag(herzfrequenz);
  }
  return normalerSchlag(rhythmus, herzfrequenz, 1);
}

/** Ein neuer Rhythmus gilt ab der nächsten R-Zacke. Nur ein begonnener Extraschlag wird noch fertig. */
export function naechsterSchlag(letzter: Schlag, rhythmus: Rhythmus, herzfrequenz: number): Schlag {
  if (letzter.ende === EXTRASCHLAG) {
    return pauseNachExtraschlag(letzter.herzfrequenz);
  }
  if (rhythmus !== 'extrasystole' || letzter.rhythmus !== 'extrasystole') {
    return ersterSchlag(rhythmus, herzfrequenz);
  }
  if (letzter.nochNormale <= 1) {
    return schlagVorExtraschlag(herzfrequenz);
  }
  return normalerSchlag('extrasystole', herzfrequenz, letzter.nochNormale - 1);
}

/** Spannung in Millivolt, seitR Sekunden nach der R-Zacke, mit der dieser Schlag beginnt. */
export function spannungImSchlag(seitR: number, schlag: Schlag): number {
  if (schlag.rhythmus === 'normal') {
    return spannung(seitR, schlag.herzfrequenz);
  }
  const bisR = seitR - schlag.abstand; // negativ, weil die nächste R-Zacke noch kommt
  return (
    summe(schlag.anfang, seitR, schlag.herzfrequenz) +
    summe(schlag.ende, bisR, schlag.herzfrequenz) +
    flimmern(seitR, schlag.phasen) * (1 - gauss(seitR, RUHE_UM_R)) * (1 - gauss(bisR, RUHE_UM_R))
  );
}

function summe(wellen: Welle[], zeit: number, herzfrequenz: number): number {
  // Bazett wie in ekg.ts: Die QT-Zeit wächst mit der Wurzel des Schlagabstands.
  const dehnung = Math.sqrt(schlagabstand(herzfrequenz) / schlagabstand(RUHEFREQUENZ));
  let ergebnis = 0;
  for (const welle of wellen) {
    const faktor = welle.dehnbar ? dehnung : 1;
    ergebnis += welle.hoehe * gauss(zeit - welle.mitte * faktor, welle.breite * faktor);
  }
  return ergebnis;
}

function flimmern(zeit: number, phasen: number[]): number {
  let ergebnis = 0;
  for (const [i, phase] of phasen.entries()) {
    const welle = FLIMMERWELLEN[i];
    ergebnis += welle.hoehe * Math.sin(2 * Math.PI * welle.proSekunde * zeit + phase);
  }
  return ergebnis;
}

function gauss(entfernung: number, breite: number): number {
  return Math.exp(-(entfernung * entfernung) / (2 * breite * breite));
}
