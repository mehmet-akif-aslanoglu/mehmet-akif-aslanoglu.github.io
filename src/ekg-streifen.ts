// Schreibt die EKG-Kurve auf das Papier und verbindet sie mit Regler und Knopf.

import { gewaehlterRhythmus, zeigeSatz, zusatzZurBeschreibung } from './demo-rhythmen.ts';
import { ersterSchlag, naechsterSchlag, spannungImSchlag } from './rhythmen.ts';
import type { Rhythmus } from './rhythmen.ts';

// Maße auf dem Papier in Millimetern
const MM_PRO_SEKUNDE = 25;
const MM_PRO_MILLIVOLT = 10;
const PAPIERHOEHE = 30;
const NULLLINIE = 10; // Abstand zum unteren Rand
const LUECKE = 8; // leeres Papier vor der Schreibspitze

// Papier für den Ausdruck, passend zu @media print in style.css
const DRUCKBREITE = 180; // in Millimetern
const DRUCKPIXEL = 4; // Pixel pro Millimeter
const DRUCKSCHAERFE = 4; // viermal so fein wie ein einfacher Bildschirm

const LINIENBREITE = 1.8; // in Pixeln
const GROESSTER_SCHRITT = 0.2; // in Pixeln, ab 0,5 werden die R-Zacken sichtbar verschieden hoch
const LAENGSTER_ZEITSCHRITT = 0.05; // in Sekunden
const ANFANG_IM_SCHLAG = 0.6; // ein volles Papier beginnt in der Ruhe zwischen T- und P-Welle

/** Schreibt die Kurve wie ein EKG-Gerät von links nach rechts. */
class Schreiber {
  herzfrequenz = 72; // vom Regler
  rhythmus: Rhythmus = 'normal'; // von der Auswahl
  angehalten = false; // vom Knopf
  eingefroren = false; // mitten im Lauf angehalten, das Bild bleibt genau so stehen
  imBild = false;

  private kontext: CanvasRenderingContext2D;
  private papierbreite = 0;
  private groessterSchritt = 0;

  private spitze = 0; // Abstand der Schreibspitze zum linken Rand
  private seitR = 0; // Sekunden seit der letzten R-Zacke
  private schlag = ersterSchlag('normal', 72); // wechselt nur an einer R-Zacke, sonst springt die Kurve

  // Kopie der Kurve beim Anhalten und die Stelle, an der es danach weitergeht
  private standbild = document.createElement('canvas');
  private standSpitze = 0;
  private standSeitR = 0;
  private standSchlag = this.schlag;

  private letztesBild = 0; // Zeitpunkt in Millisekunden
  private naechstesBild = 0; // Nummer, unter der das Bild beim Browser bestellt ist

  constructor(kontext: CanvasRenderingContext2D) {
    this.kontext = kontext;
  }

  /** Legt neues Papier ein, so groß wie der Streifen auf dem Bildschirm. */
  legePapierEin(): void {
    const { width, height } = this.kontext.canvas.getBoundingClientRect();
    this.richteEin(width, height, devicePixelRatio);
    if (this.eingefroren) {
      this.zeigeStandbild();
    }
  }

  /** Merkt sich Bild und Schreibspitze, denn neues Papier wird sofort voll beschrieben. */
  friereEin(): void {
    const canvas = this.kontext.canvas;
    this.standbild.width = canvas.width;
    this.standbild.height = canvas.height;
    this.standbild.getContext('2d')?.drawImage(canvas, 0, 0);
    this.standSpitze = this.spitze;
    this.standSeitR = this.seitR;
    this.standSchlag = this.schlag;
  }

  /** Beginnt links und behält den Maßstab. Schmaleres Papier schneidet rechts etwas ab. */
  private zeigeStandbild(): void {
    const { width, height } = this.kontext.canvas;
    const breite = (this.standbild.width * height) / this.standbild.height;
    this.kontext.save();
    this.kontext.resetTransform();
    this.kontext.clearRect(0, 0, width, height);
    this.kontext.drawImage(this.standbild, 0, 0, breite, height);
    this.kontext.restore();

    this.spitze = this.standSpitze;
    this.seitR = this.standSeitR;
    this.schlag = this.standSchlag;
  }

  /** Legt das Papier für den Ausdruck ein und hält an, damit darauf eine volle, normale Kurve steht. */
  legeDruckpapierEin(): void {
    cancelAnimationFrame(this.naechstesBild);
    const gewaehlt = this.rhythmus;
    this.rhythmus = 'normal';
    this.richteEin(DRUCKBREITE * DRUCKPIXEL, PAPIERHOEHE * DRUCKPIXEL, DRUCKSCHAERFE);
    this.rhythmus = gewaehlt;
  }

  private richteEin(breite: number, hoehe: number, schaerfe: number): void {
    const canvas = this.kontext.canvas;
    const mm = hoehe / PAPIERHOEHE;
    // Schon das Setzen der Größe leert das Canvas.
    canvas.width = Math.round(breite * schaerfe);
    canvas.height = Math.round(hoehe * schaerfe);

    // Ab jetzt zählt das Canvas in Millimetern: x ab dem linken Rand, y von der Nulllinie nach oben.
    const massstab = mm * schaerfe;
    this.kontext.setTransform(massstab, 0, 0, -massstab, 0, (PAPIERHOEHE - NULLLINIE) * massstab);
    this.kontext.lineWidth = LINIENBREITE / mm;
    this.kontext.lineJoin = 'round';
    this.kontext.lineCap = 'round';

    this.papierbreite = breite / mm;
    this.groessterSchritt = GROESSTER_SCHRITT / mm;
    this.beschreibeGanz();
  }

  /** Schreibt das leere Papier auf einmal voll. */
  private beschreibeGanz(): void {
    this.spitze = 0;
    this.schlag = ersterSchlag(this.rhythmus, this.herzfrequenz);
    this.seitR = ANFANG_IM_SCHLAG * this.schlag.abstand;
    this.schreibeBis(this.papierbreite);
  }

  /** Läuft nur, solange der Streifen zu sehen und nicht angehalten ist. */
  starteOderStoppe(): void {
    cancelAnimationFrame(this.naechstesBild); // damit nie zwei Schleifen gleichzeitig laufen
    if (this.imBild && !this.angehalten) {
      this.naechstesBild = requestAnimationFrame(this.zeichneBild);
    }
  }

  // Als Pfeilfunktion, damit `this` erhalten bleibt, wenn der Browser sie aufruft.
  private zeichneBild = (jetzt: number): void => {
    // Nach einer Pause ist viel Zeit vergangen. Ohne die Grenze würde die Spitze springen.
    const sekunden = Math.min((jetzt - this.letztesBild) / 1000, LAENGSTER_ZEITSCHRITT);
    this.letztesBild = jetzt;
    this.schreibeWeiter(sekunden);
    this.naechstesBild = requestAnimationFrame(this.zeichneBild);
  };

  private schreibeWeiter(sekunden: number): void {
    if (this.spitze >= this.papierbreite) {
      this.spitze = 0;
      this.loesche(0, LUECKE);
    }
    const ziel = this.spitze + sekunden * MM_PRO_SEKUNDE;
    // Gelöscht wird weit vor der Spitze. Direkt an der Spitze bekäme die Linie Kerben.
    this.loesche(this.spitze + LUECKE, ziel + LUECKE);
    this.schreibeBis(ziel);
  }

  private schreibeBis(ziel: number): void {
    const strecke = ziel - this.spitze;
    const schritte = Math.ceil(strecke / this.groessterSchritt);

    this.kontext.beginPath();
    this.kontext.moveTo(this.spitze, this.ausschlag());
    for (let i = 0; i < schritte; i++) {
      this.spitze += strecke / schritte;
      this.lassZeitVergehen(strecke / schritte / MM_PRO_SEKUNDE);
      this.kontext.lineTo(this.spitze, this.ausschlag());
    }
    this.kontext.stroke();
  }

  private lassZeitVergehen(sekunden: number): void {
    this.seitR += sekunden;
    if (this.seitR >= this.schlag.abstand) {
      this.seitR -= this.schlag.abstand;
      this.schlag = naechsterSchlag(this.schlag, this.rhythmus, this.herzfrequenz);
    }
  }

  private ausschlag(): number {
    return spannungImSchlag(this.seitR, this.schlag) * MM_PRO_MILLIVOLT;
  }

  /** Beginnt 1 mm weiter links, sonst bleiben am Rand halb gelöschte Pixel stehen. */
  private loesche(von: number, bis: number): void {
    this.kontext.clearRect(von - 1, -NULLLINIE, bis - von + 1, PAPIERHOEHE);
  }
}

/** Holt ein Element, das in index.html stehen muss. */
function finde<T extends HTMLElement>(auswahl: string): T {
  const element = document.querySelector<T>(auswahl);
  if (!element) {
    throw new Error(`${auswahl} fehlt in index.html`);
  }
  return element;
}

/**
 * Rundet --mm auf ganze Bildschirmpunkte ab. Bei 125 % Skalierung in Windows
 * wären es sonst 6,25 Punkte, und das Raster würde ungleichmäßig.
 */
function rundeMillimeter(papier: HTMLElement): void {
  const ausCss = getComputedStyle(document.documentElement).getPropertyValue('--mm');
  const punkte = Math.floor(parseFloat(ausCss) * devicePixelRatio);
  papier.style.setProperty('--mm', `${punkte / devicePixelRatio}px`);
}

function verbindeReglerUndKnopf(schreiber: Schreiber): void {
  const canvas = finde<HTMLCanvasElement>('#ekg-kurve');
  const regler = finde<HTMLInputElement>('#herzfrequenz');
  const anzeige = finde<HTMLOutputElement>('#herzfrequenz-anzeige');
  const knopf = finde<HTMLButtonElement>('#ekg-knopf');
  const auswahl = finde<HTMLFieldSetElement>('#rhythmen');

  const uebernimmWert = (): void => {
    schreiber.herzfrequenz = regler.valueAsNumber;
    schreiber.rhythmus = gewaehlterRhythmus();
    zeigeSatz(schreiber.rhythmus);
    anzeige.textContent = `${regler.value}/min`;
    canvas.ariaLabel = `Synthetisches EKG, Ableitung II, ${regler.value} Schläge pro Minute${zusatzZurBeschreibung(schreiber.rhythmus)}`;
  };

  uebernimmWert(); // Firefox stellt den Regler nach dem Neuladen wieder her.
  const stelleUm = (): void => {
    if (schreiber.eingefroren) {
      return; // der neue Wert gilt erst ab „Weiter“
    }
    uebernimmWert();
    if (schreiber.angehalten) {
      schreiber.legePapierEin(); // noch nie gestartet: Die stehende Kurve soll zur Anzeige passen.
    }
  };
  regler.addEventListener('input', stelleUm);
  auswahl.addEventListener('change', stelleUm);

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    schreiber.angehalten = true;
    knopf.textContent = 'Starten';
  }

  knopf.addEventListener('click', () => {
    schreiber.angehalten = !schreiber.angehalten;
    schreiber.eingefroren = schreiber.angehalten;
    if (schreiber.angehalten) {
      schreiber.friereEin();
    } else {
      uebernimmWert();
    }
    knopf.textContent = schreiber.angehalten ? 'Weiter' : 'Anhalten';
    schreiber.starteOderStoppe();
  });
}

function beobachtePapier(schreiber: Schreiber): void {
  const papier = finde<HTMLElement>('.ekg-papier');

  rundeMillimeter(papier);
  window.addEventListener('resize', () => rundeMillimeter(papier));

  // Beide Beobachter melden sich auch gleich nach dem Start einmal.
  const groesse = new ResizeObserver(() => schreiber.legePapierEin());
  const sichtbarkeit = new IntersectionObserver((meldungen) => {
    for (const meldung of meldungen) {
      schreiber.imBild = meldung.isIntersecting;
    }
    schreiber.starteOderStoppe();
  });
  groesse.observe(papier);
  sichtbarkeit.observe(papier);
}

function bereiteDruckVor(schreiber: Schreiber): void {
  window.addEventListener('beforeprint', () => schreiber.legeDruckpapierEin());
  window.addEventListener('afterprint', () => {
    schreiber.legePapierEin();
    schreiber.starteOderStoppe();
  });
}

export function starteEkg(): void {
  const kontext = finde<HTMLCanvasElement>('#ekg-kurve').getContext('2d');
  if (!kontext) {
    return;
  }
  const schreiber = new Schreiber(kontext);
  verbindeReglerUndKnopf(schreiber);
  beobachtePapier(schreiber);
  bereiteDruckVor(schreiber);
}
