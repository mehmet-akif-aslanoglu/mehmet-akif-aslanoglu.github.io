// Stellt die Projekte als Akten in eine Schublade. Eine steht vorne, von den anderen schaut der Reiter heraus.
// Ohne JavaScript und im Ausdruck stehen die Projekte einfach untereinander.

interface Akte {
  artikel: HTMLElement;
  reiter: HTMLButtonElement;
  inhalt: HTMLElement;
}

const DAUER = 950; // in Millisekunden, einmal heraus und hinten wieder hinein
const VERSATZ = 200; // so viel später folgt die zweite Akte, wenn zwei nach hinten müssen
const OBEN = 0.5; // zur Hälfte der Zeit ist die Akte ganz heraußen

/** Packt den Inhalt eines Projekts in eine Akte mit Reiter. Der Name steht in der Überschrift vor dem Doppelpunkt. */
function legeAkteAn(artikel: HTMLElement, spalte: number): Akte {
  const inhalt = document.createElement('div');
  inhalt.className = 'inhalt';
  inhalt.id = `${artikel.id}-inhalt`;
  inhalt.append(...artikel.childNodes);

  const reiter = document.createElement('button');
  reiter.type = 'button';
  reiter.className = 'reiter';
  reiter.textContent = inhalt.querySelector('h3')?.textContent?.split(':')[0] ?? artikel.id;
  reiter.setAttribute('aria-controls', inhalt.id);

  artikel.classList.add('akte');
  artikel.style.setProperty('--spalte', String(spalte));
  artikel.append(reiter, inhalt);
  return { artikel, reiter, inhalt };
}

class Schublade {
  private fach: HTMLElement;
  private reihenfolge: Akte[]; // die vorderste zuerst
  private bewegungen: Animation[] = [];

  constructor(fach: HTMLElement, akten: Akte[]) {
    this.fach = fach;
    this.reihenfolge = akten;
    this.stelleAuf();
  }

  /** Holt eine Akte nach vorne. Alle, die davor stehen, wandern der Reihe nach ganz nach hinten. */
  holeNachVorne(artikel: HTMLElement, bewegt: boolean): void {
    for (const bewegung of this.bewegungen) {
      bewegung.finish(); // beim schnellen Klicken nicht zwei Bewegungen mischen
    }
    this.bewegungen = [];

    const stelle = this.reihenfolge.findIndex((akte) => akte.artikel === artikel);
    if (stelle < 1) {
      return; // steht schon vorne
    }
    const davor = this.reihenfolge.slice(0, stelle);
    const obenVorher = new Map(this.reihenfolge.map((akte) => [akte, akte.artikel.offsetTop]));
    const hoeheVorher = this.fach.offsetHeight;
    davor.forEach(({ artikel }, nummer) => {
      const warten = bewegt ? nummer * VERSATZ + OBEN * DAUER : 0;
      artikel.style.setProperty('--warten', `${warten}ms`);
    });

    this.reihenfolge = [...this.reihenfolge.slice(stelle), ...davor];
    this.stelleAuf();

    if (bewegt) {
      this.bewege(davor, obenVorher, hoeheVorher);
    }
  }

  private stelleAuf(): void {
    this.reihenfolge.forEach(({ artikel, reiter, inhalt }, platz) => {
      const vorne = platz === 0;
      artikel.classList.toggle('vorne', vorne);
      artikel.style.setProperty('--platz', String(platz));
      reiter.setAttribute('aria-expanded', String(vorne));
      inhalt.inert = !vorne; // verdeckte Links sind sonst mit der Tastatur erreichbar
    });
  }

  /** Alles steht schon am neuen Platz. Die Animation beginnt am alten und endet dort, wo nichts mehr zu tun ist. */
  private bewege(wandernde: Akte[], obenVorher: Map<Akte, number>, hoeheVorher: number): void {
    const hoeheNachher = this.fach.offsetHeight;
    const gesamt = DAUER + (wandernde.length - 1) * VERSATZ;

    // Die Schublade passt sich erst an, wenn die Akte heraußen ist.
    this.bewegungen.push(
      this.fach.animate(
        [
          { height: `${hoeheVorher}px`, easing: 'linear' },
          { height: `${hoeheVorher}px`, offset: OBEN * 0.8, easing: 'ease-in-out' },
          { height: `${hoeheNachher}px` },
        ],
        gesamt,
      ),
    );

    this.reihenfolge.forEach((akte, platz) => {
      const { artikel } = akte;
      const start = (obenVorher.get(akte) ?? 0) - artikel.offsetTop;
      const nummer = wandernde.indexOf(akte);

      if (nummer < 0) {
        this.bewegungen.push(
          artikel.animate([{ transform: `translateY(${start}px)` }, { transform: 'none' }], {
            duration: gesamt,
            easing: 'ease-in-out',
          }),
        );
        return;
      }

      const heraus = `translateY(${-hoeheVorher}px)`;
      const davor = 20 - nummer; // über allen anderen
      const dahinter = 10 - platz; // wie in style.css
      const klicks = { '--klicks': 'none' }; // sonst trifft ein Doppelklick die Akte, die gerade darüberfliegt
      this.bewegungen.push(
        artikel.animate(
          [
            { transform: `translateY(${start}px)`, zIndex: davor, easing: 'ease-in', ...klicks },
            { transform: heraus, zIndex: davor, offset: OBEN },
            { transform: heraus, zIndex: dahinter, offset: OBEN, easing: 'ease-out' },
            { transform: 'none', zIndex: dahinter, ...klicks },
          ],
          { duration: DAUER, delay: nummer * VERSATZ, fill: 'backwards' },
        ),
      );
    });
  }
}

export function starteSchublade(): void {
  const artikel = [...document.querySelectorAll<HTMLElement>('#projekte article')];
  if (artikel.length === 0) {
    return;
  }

  const fach = document.createElement('div');
  fach.className = 'fach';
  const blende = document.createElement('div');
  blende.className = 'blende';
  blende.ariaHidden = 'true'; // nur Zierde
  const kasten = document.createElement('div');
  kasten.className = 'schublade';
  kasten.style.setProperty('--anzahl', String(artikel.length));
  artikel[0].before(kasten);
  kasten.append(fach, blende);
  fach.append(...artikel);

  const schublade = new Schublade(fach, artikel.map(legeAkteAn));
  const wenigBewegung = window.matchMedia('(prefers-reduced-motion: reduce)');

  for (const einzelner of artikel) {
    einzelner.addEventListener('click', () => {
      // Der zweite Klick eines Doppelklicks soll die Bewegung nicht abbrechen.
      if (!einzelner.classList.contains('vorne')) {
        schublade.holeNachVorne(einzelner, !wenigBewegung.matches);
      }
    });
  }

  // Links wie „LabExplain“ im Werdegang: Die Akte steht schon vorne, wenn die Seite dort ankommt.
  const holeZiel = (anker: string): void => {
    const ziel = artikel.find(({ id }) => `#${id}` === anker);
    if (ziel) {
      schublade.holeNachVorne(ziel, false);
    }
  };
  for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')) {
    link.addEventListener('click', () => holeZiel(link.hash));
  }
  window.addEventListener('hashchange', () => holeZiel(location.hash)); // Zurück-Taste
  holeZiel(location.hash);

  // Bilder in den hinteren Akten würde der Browser sonst erst laden, wenn sie nach vorne kommen.
  window.addEventListener('load', () => {
    for (const bild of fach.querySelectorAll('img')) {
      bild.loading = 'eager';
    }
  });
}
