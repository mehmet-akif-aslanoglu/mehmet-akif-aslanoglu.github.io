// Liest die Auswahl unter dem EKG und zeigt den passenden Satz. Die Texte stehen in index.html.

import type { Rhythmus } from './rhythmen.ts';

export function gewaehlterRhythmus(): Rhythmus {
  const feld = document.querySelector<HTMLInputElement>('input[name="rhythmus"]:checked');
  return (feld?.value ?? 'normal') as Rhythmus;
}

export function zeigeSatz(rhythmus: Rhythmus): void {
  for (const satz of document.querySelectorAll<HTMLElement>('[data-rhythmus]')) {
    satz.hidden = satz.dataset.rhythmus !== rhythmus;
  }
}

/** Zusatz für Screenreader, bei Normal bleibt die Beschreibung der Kurve wie bisher. */
export function zusatzZurBeschreibung(rhythmus: Rhythmus): string {
  const zusaetze = {
    normal: '',
    vorhofflimmern: ' im Mittel, Vorhofflimmern',
    extrasystole: ' im Mittel, mit ventrikulären Extrasystolen',
  };
  return zusaetze[rhythmus];
}
