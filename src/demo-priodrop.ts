// PrioDrop zum Ausprobieren. Die Rechenregel ist aus dem öffentlichen Code des Projekts
// (PrioDrop_Frontend, src/app/core/priodrop.ts) neu geschrieben. Die Fälle sind erfunden.

type Haus = 'A' | 'B';

interface Fall {
  schwere: number; // 0 bis 1
  stunden: number; // bis zur OP
}

// Am Anfang liegen die beiden knapp beieinander: 59,8 und 59,4 Punkte.
const START: Record<Haus, Fall> = {
  A: { schwere: 0.78, stunden: 122 },
  B: { schwere: 0.77, stunden: 118 },
};

/** 70 Punkte für die Schwere, 30 für die Nähe zur OP. Die Nähe halbiert sich mit je 48 Stunden. */
function score({ schwere, stunden }: Fall): number {
  return 70 * schwere + 30 * 0.5 ** (stunden / 48);
}

function istNotfall({ stunden }: Fall): boolean {
  return stunden <= 24;
}

/** Wer bekommt das Blut? null heißt: Der Chefarzt entscheidet. */
function automatisch(a: Fall, b: Fall): Haus | null {
  const abstand = Math.abs(score(a) - score(b));
  const notfall = istNotfall(a) || istNotfall(b);
  if (abstand > 5 || (notfall && abstand > 0)) {
    return score(a) > score(b) ? 'A' : 'B';
  }
  return null;
}

function komma(zahl: number, stellen = 1): string {
  return zahl.toLocaleString('de-AT', { minimumFractionDigits: stellen, maximumFractionDigits: stellen });
}

/** Mit zwei Stellen, wenn eine Stelle „0,0“ oder genau die Grenze „5,0“ vortäuschen würde. */
function abstandAlsText(abstand: number): string {
  const gerundet = komma(abstand);
  const irrefuehrend = (abstand > 0 && gerundet === komma(0)) || (abstand > 5 && gerundet === komma(5));
  return irrefuehrend ? komma(Math.ceil(abstand * 100) / 100, 2) : gerundet;
}

function ergebnis(a: Fall, b: Fall, wahl: Haus | null): string {
  const abstand = Math.abs(score(a) - score(b));
  const sieger = automatisch(a, b);
  if (sieger && abstand > 5) {
    return `Das Blut bekommt Krankenhaus ${sieger}. Der Abstand ist ${abstandAlsText(abstand)} Punkte, also mehr als 5.`;
  }
  if (sieger) {
    return `Das Blut bekommt Krankenhaus ${sieger}. Im Notfall zählt der höhere Score, auch bei nur ${abstandAlsText(abstand)} Punkten Abstand.`;
  }
  if (wahl) {
    return `Der Chefarzt hat entschieden: Das Blut bekommt Krankenhaus ${wahl}.`;
  }
  const grund = abstand === 0 ? 'Beide Scores sind gleich.' : `Der Abstand ist nur ${abstandAlsText(abstand)} Punkte.`;
  return `Hier entscheidet der Chefarzt. ${grund}`;
}

function spalte(haus: Haus): string {
  const { schwere, stunden } = START[haus];
  return `
    <fieldset data-haus="${haus}">
      <legend>Krankenhaus ${haus}</legend>
      <label for="pd-schwere-${haus}">Schwere <span aria-hidden="true" data-wert="schwere"></span></label>
      <input id="pd-schwere-${haus}" name="schwere" type="range" min="0.1" max="1" step="0.01" value="${schwere}">
      <label for="pd-stunden-${haus}">OP in <span aria-hidden="true" data-wert="stunden"></span></label>
      <input id="pd-stunden-${haus}" name="stunden" type="range" min="0" max="168" step="1" value="${stunden}">
      <p class="pd-score"><strong data-wert="score"></strong> von 100 Punkten</p>
      <div class="pd-balken" aria-hidden="true"><div></div></div>
    </fieldset>`;
}

const VORLAGE = `
  <h4>PrioDrop zum Ausprobieren</h4>
  <p class="pd-hinweis">Die Rechenregel stammt aus dem Code des Projekts, die Fälle sind erfunden. Die Schwere wird hier von Hand eingestellt, weil die KI-Anbindung noch fehlt.</p>
  <div class="pd-spalten">${spalte('A')}${spalte('B')}</div>
  <p class="pd-regel">Score = 70 × Schwere (0 bis 1) + 30 × OP-Nähe. Die OP-Nähe ist 1 bei sofortiger OP und halbiert sich mit je 48 Stunden. Bis 24 Stunden ist es ein Notfall.</p>
  <p class="pd-ergebnis" role="status"><span class="pd-vorlesen"></span> <strong></strong></p>
  <fieldset class="pd-wahl">
    <legend>Als Chefarzt wählen</legend>
    <label><input type="radio" name="pd-wahl" value="A"> Krankenhaus A</label>
    <label><input type="radio" name="pd-wahl" value="B"> Krankenhaus B</label>
  </fieldset>`;

function finde<T extends Element = HTMLElement>(wurzel: Element, auswahl: string): T {
  return wurzel.querySelector<T>(auswahl)!;
}

/** Liest die Regler eines Krankenhauses und schreibt Werte, Score und Balken dazu. */
function zeigeFall(demo: Element, haus: Haus): Fall {
  const feld = finde(demo, `[data-haus="${haus}"]`);
  const schwere = finde<HTMLInputElement>(feld, '[name="schwere"]');
  const stunden = finde<HTMLInputElement>(feld, '[name="stunden"]');
  const fall = { schwere: schwere.valueAsNumber, stunden: stunden.valueAsNumber };

  const schwereText = `${komma(fall.schwere, 2)} von 1`;
  const einheit = fall.stunden === 1 ? 'Stunde' : 'Stunden';
  const stundenText = `${fall.stunden} ${einheit}${istNotfall(fall) ? ', Notfall' : ''}`;
  schwere.setAttribute('aria-valuetext', schwereText);
  stunden.setAttribute('aria-valuetext', stundenText);
  finde(feld, '[data-wert="schwere"]').textContent = schwereText;
  finde(feld, '[data-wert="stunden"]').textContent = stundenText;
  finde(feld, '[data-wert="score"]').textContent = komma(score(fall));
  finde(feld, '.pd-balken div').style.width = `${score(fall)}%`;
  return fall;
}

function zeige(demo: Element): void {
  const a = zeigeFall(demo, 'A');
  const b = zeigeFall(demo, 'B');
  const gewaehlt = demo.querySelector<HTMLInputElement>('[name="pd-wahl"]:checked');
  const wahl = (gewaehlt?.value ?? null) as Haus | null;

  finde(demo, '.pd-wahl').hidden = automatisch(a, b) !== null;
  // Die Punkte stehen schon sichtbar darüber, der Screenreader bekommt sie mit dem Ergebnis.
  finde(demo, '.pd-vorlesen').textContent = `A: ${komma(score(a))} Punkte, B: ${komma(score(b))} Punkte.`;
  finde(demo, '.pd-ergebnis strong').textContent = ergebnis(a, b, wahl);
}

/** Setzt die Demo an die Stelle des Screenshots. Ohne JavaScript und im Ausdruck bleibt alles wie vorher. */
export function starteDemoPriodrop(): void {
  const bild = document.querySelector('#priodrop figure');
  if (!bild) {
    return;
  }
  const demo = document.createElement('div');
  demo.className = 'demo-priodrop';
  demo.innerHTML = VORLAGE;
  bild.classList.add('pd-ersetzt');
  bild.before(demo);

  demo.addEventListener('input', (ereignis) => {
    // Bei neuen Werten gilt eine frühere Wahl nicht mehr.
    if ((ereignis.target as HTMLInputElement).type === 'range') {
      for (const knopf of demo.querySelectorAll<HTMLInputElement>('[name="pd-wahl"]')) {
        knopf.checked = false;
      }
    }
    zeige(demo);
  });
  zeige(demo);
}
