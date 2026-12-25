// „LabExplain zum Ausprobieren“: ersetzt am Bildschirm das Bild in der LabExplain-Akte.
// Ohne JavaScript bleibt das Bild stehen. Eingaben werden nirgends gespeichert oder gesendet.
// Das CSS (demo-labor.css) bindet style.css ein, damit im Build nur eine CSS-Datei entsteht.

type Geschlecht = 'frau' | 'mann';
type Bereich = [von: number, bis: number];

interface Laborwert {
  name: string;
  einheit: string;
  stellen: number; // Nachkommastellen der Grenzen
  frau: Bereich;
  mann: Bereich;
  erklaerung: string;
  seite: string; // Teil der Adresse auf gesundheit.gv.at
}

// Referenzbereiche für Erwachsene, abgelesen am 25. Dezember 2026 auf gesundheit.gv.at
const QUELLE = 'https://www.gesundheit.gv.at/labor/laborwerte/';
const WERTE: Laborwert[] = [
  {
    name: 'MCH',
    einheit: 'pg',
    stellen: 0,
    frau: [26, 34],
    mann: [26, 34],
    erklaerung: 'MCH sagt, wie viel roter Blutfarbstoff im Schnitt in einem roten Blutkörperchen steckt.',
    seite: 'blutbild/blutbild-05-mch1-hk.html',
  },
  {
    name: 'Hämoglobin',
    einheit: 'g/dL',
    stellen: 1,
    frau: [12.5, 15],
    mann: [13, 17],
    erklaerung: 'Hämoglobin ist der rote Blutfarbstoff. Er transportiert den Sauerstoff im Blut.',
    seite: 'blutbild/haemoglobin.html',
  },
  {
    name: 'Leukozyten',
    einheit: 'G/L',
    stellen: 1,
    frau: [4, 10],
    mann: [4, 10],
    erklaerung: 'Leukozyten sind die weißen Blutkörperchen. Sie wehren Krankheitserreger ab.',
    seite: 'blutbild/blutbild-10-leuko2-hk.html',
  },
  {
    name: 'Kalium',
    einheit: 'mmol/L',
    stellen: 1,
    frau: [3.5, 5.5],
    mann: [3.5, 5.5],
    erklaerung: 'Kalium ist ein Mineralstoff, der vor allem in den Körperzellen steckt.',
    seite: 'niere-harn/kalium.html',
  },
  {
    name: 'Kreatinin',
    einheit: 'mg/dL',
    stellen: 1,
    frau: [0.5, 1],
    mann: [0.5, 1.2],
    erklaerung: 'Kreatinin ist ein Abfallstoff, den die Nieren ausscheiden. Der Wert hilft, die Nieren zu beurteilen.',
    seite: 'niere-harn/kreatinin.html',
  },
];

/** Liest „12,5“ oder „12.5“. Alles andere ergibt NaN. */
function liesZahl(text: string): number {
  return /^(\d+([.,]\d*)?|[.,]\d+)$/.test(text) ? Number(text.replace(',', '.')) : NaN;
}

/** Die Grenzen selbst zählen noch zum Bereich. */
function ordneEin(zahl: number, [von, bis]: Bereich): string {
  if (zahl < von) {
    return 'Unter dem Referenzbereich.';
  }
  return zahl > bis ? 'Über dem Referenzbereich.' : 'Im Referenzbereich.';
}

/** Platz der Markierung in Prozent. Der Bereich liegt im mittleren Drittel, was weiter weg ist, bleibt am Rand. */
function platzAufLinie(zahl: number, [von, bis]: Bereich): number {
  const breite = bis - von;
  const anteil = (zahl - (von - breite)) / (3 * breite);
  return Math.min(Math.max(anteil, 0), 1) * 100;
}

function schreibe(zahl: number, stellen: number): string {
  return zahl.toLocaleString('de-AT', { minimumFractionDigits: stellen, maximumFractionDigits: stellen });
}

const VORLAGE = `
  <h4>LabExplain zum Ausprobieren</h4>
  <div class="demo-felder">
    <label>Laborwert <select></select></label>
    <label>Gemessener Wert
      <span class="demo-eingabe"><input type="text" inputmode="decimal" autocomplete="off" value="35" /> <span class="demo-einheit"></span></span>
    </label>
    <fieldset>
      <legend>Geschlecht</legend>
      <label><input type="radio" name="demo-labor-geschlecht" value="frau" checked /> Frau</label>
      <label><input type="radio" name="demo-labor-geschlecht" value="mann" /> Mann</label>
    </fieldset>
  </div>
  <p class="demo-erklaerung"></p>
  <p class="demo-ergebnis" role="status"></p>
  <div class="demo-linie" aria-hidden="true">
    <span class="demo-bereich"></span>
    <span class="demo-marke"></span>
    <span class="demo-von"></span>
    <span class="demo-bis"></span>
  </div>
  <p class="demo-klein">
    Nur für Erwachsene. Quelle: <a>gesundheit.gv.at</a>.
    Jedes Labor hat eigene Referenzbereiche, das hier ersetzt keinen Befund.
  </p>
  <p class="demo-klein">
    Das ist eine kleine Nachbildung für diese Seite. Das echte LabExplain rechnete mit Spring Boot
    und einer Datenbank mit 216 Referenzbereichen, die nicht mehr online ist.
  </p>
`;

export function starteDemoLabor(): void {
  const bild = document.querySelector('#labexplain figure');
  if (!bild) {
    return;
  }
  const demo = document.createElement('div');
  demo.className = 'demo-labor';
  demo.innerHTML = VORLAGE;

  const finde = <T extends Element = HTMLElement>(auswahl: string): T => demo.querySelector<T>(auswahl)!;
  const wahl = finde<HTMLSelectElement>('select');
  const eingabe = finde<HTMLInputElement>('input[type="text"]');
  const geschlecht = finde<HTMLFieldSetElement>('fieldset');
  const ergebnis = finde('.demo-ergebnis');
  const marke = finde('.demo-marke');

  for (const wert of WERTE) {
    wahl.add(new Option(wert.name));
  }

  function zeige(): void {
    const wert = WERTE[wahl.selectedIndex];
    const gewaehlt = finde<HTMLInputElement>('input[type="radio"]:checked').value as Geschlecht;
    const bereich = wert[gewaehlt];
    const [von, bis] = bereich.map((grenze) => schreibe(grenze, wert.stellen));

    geschlecht.hidden = String(wert.frau) === String(wert.mann);
    finde('.demo-einheit').textContent = wert.einheit;
    finde('.demo-erklaerung').textContent = wert.erklaerung;
    finde('.demo-von').textContent = von;
    finde('.demo-bis').textContent = bis;
    finde<HTMLAnchorElement>('a').href = QUELLE + wert.seite;

    const text = eingabe.value.trim();
    const zahl = liesZahl(text);
    // Mehr als das Hundertfache der oberen Grenze ist sicher ein Tippfehler.
    const gueltig = zahl > 0 && zahl <= bereich[1] * 100;
    marke.hidden = !gueltig;

    if (gueltig) {
      const urteil = document.createElement('strong');
      urteil.textContent = ordneEin(zahl, bereich);
      marke.style.left = `${platzAufLinie(zahl, bereich)}%`;
      ergebnis.replaceChildren(
        urteil,
        ` ${wert.name} ${text.replace('.', ',')} ${wert.einheit}, der Bereich ist ${von} bis ${bis} ${wert.einheit}.`,
      );
    } else if (text === '') {
      ergebnis.textContent = 'Gib eine Zahl ein.';
    } else if (zahl > 0) {
      ergebnis.textContent = 'Diese Zahl ist viel zu groß. Stimmt die Einheit?';
    } else {
      ergebnis.textContent = 'Bitte eine Zahl größer als 0 eingeben, zum Beispiel 4,5.';
    }
  }

  wahl.addEventListener('change', () => {
    eingabe.value = ''; // eine Zahl in pg passt nicht zu mg/dL
    zeige();
  });
  eingabe.addEventListener('input', zeige);
  geschlecht.addEventListener('change', zeige);

  zeige();
  bild.before(demo);
  bild.classList.add('labor-ersetzt'); // bleibt für das PDF vom Lebenslauf in der Seite
}
