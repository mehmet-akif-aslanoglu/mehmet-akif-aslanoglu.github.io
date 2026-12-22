// Berechnet eine synthetische EKG-Kurve (Ableitung II).
// Jede Welle ist eine Gaußkurve. Zeiten in Sekunden, gemessen ab der R-Zacke.

interface Welle {
  name: string;
  hoehe: number; // Ausschlag in Millivolt
  mitte: number; // Abstand zur R-Zacke
  breite: number; // Standardabweichung
  dehnbar: boolean; // rückt bei schnellerem Puls zusammen (nur die T-Welle)
}

const WELLEN: Welle[] = [
  { name: 'P', hoehe: 0.15, mitte: -0.155, breite: 0.022, dehnbar: false },
  { name: 'Q', hoehe: -0.1, mitte: -0.028, breite: 0.008, dehnbar: false },
  { name: 'R', hoehe: 1.2, mitte: 0, breite: 0.01, dehnbar: false },
  { name: 'S', hoehe: -0.25, mitte: 0.028, breite: 0.009, dehnbar: false },
  { name: 'T', hoehe: 0.3, mitte: 0.235, breite: 0.04, dehnbar: true },
];

const RUHEFREQUENZ = 72;

/** Abstand zwischen zwei R-Zacken in Sekunden. */
export function schlagabstand(herzfrequenz: number): number {
  return 60 / herzfrequenz;
}

/** Spannung in Millivolt, seitR Sekunden nach der letzten R-Zacke. */
export function spannung(seitR: number, herzfrequenz: number): number {
  const abstandRR = schlagabstand(herzfrequenz);
  // Bazett: Die QT-Zeit wächst mit der Wurzel des Schlagabstands.
  const dehnung = Math.sqrt(abstandRR / schlagabstand(RUHEFREQUENZ));

  let summe = 0;
  for (const welle of WELLEN) {
    const faktor = welle.dehnbar ? dehnung : 1;
    const mitte = welle.mitte * faktor;
    const breite = welle.breite * faktor;
    // Zwei Schläge betrachten, weil die P-Welle schon zum nächsten Schlag gehört.
    for (const rZacke of [0, abstandRR]) {
      const entfernung = seitR - rZacke - mitte;
      summe += welle.hoehe * Math.exp(-(entfernung * entfernung) / (2 * breite * breite));
    }
  }
  return summe;
}
