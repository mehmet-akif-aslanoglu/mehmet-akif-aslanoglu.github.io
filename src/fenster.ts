// Zeigt die Projekte als Prototypen in einem Fenster, wie auf einem kleinen Bildschirm.
// Die Prototypen liegen fertig in public/prototypen. Ohne JavaScript bleibt das Bild stehen.

interface Prototyp {
  id: string; // Projekt in index.html und Ordner in public/prototypen
  name: string;
  seite: string;
  hinweis: string;
}

const PROTOTYPEN: Prototyp[] = [
  {
    id: 'priodrop',
    name: 'PrioDrop',
    seite: 'index.html',
    hinweis:
      'Das echte Frontend mit erfundenen Testdaten, die Bewertung der KI ist simuliert. Mit „Abmelden“ kommst du zu den anderen Demo-Konten.',
  },
  {
    id: 'labexplain',
    name: 'LabExplain',
    seite: 'rechner.html',
    hinweis:
      'Das echte Frontend. Die Datenbank ist nicht mehr online, darum sind die Daten nachgestellt, mit Referenzbereichen für Erwachsene von gesundheit.gv.at. Das ersetzt keinen Befund.',
  },
  {
    id: 'vitalife',
    name: 'VitaLife',
    seite: 'index.html',
    hinweis: 'Für diese Seite nachgebaut, mit Testwerten. Was du eingibst, wird nirgends gespeichert.',
  },
];

const PC_BREITE = 1200; // so breit glaubt der Prototyp zu sein, angezeigt wird er verkleinert
const HANDY_BREITE = 390;

function baueFenster(bild: HTMLElement, { id, name, seite, hinweis }: Prototyp): void {
  const adresse = `/prototypen/${id}/${seite}`;
  const fenster = document.createElement('div');
  fenster.className = 'fenster';
  fenster.innerHTML = `
    <div class="fenster-leiste">
      <span class="fenster-name">${name}</span>
      <span class="fenster-groesse" role="group" aria-label="Ansicht">
        <button type="button" aria-pressed="true">PC</button>
        <button type="button" aria-pressed="false">Handy</button>
      </span>
      <button type="button" class="fenster-neu">Neu starten</button>
      <a href="${adresse}" target="_blank">Groß öffnen</a>
    </div>
    <div class="fenster-schirm"><iframe title="${name}, Prototyp zum Ausprobieren"></iframe></div>
  `;
  const text = document.createElement('p');
  text.className = 'fenster-hinweis';
  text.textContent = hinweis;

  const schirm = fenster.querySelector<HTMLElement>('.fenster-schirm')!;
  const rahmen = fenster.querySelector('iframe')!;
  const [pc, handy] = fenster.querySelectorAll<HTMLButtonElement>('.fenster-groesse button');

  // Der Rollbalken im Prototyp soll nicht auffälliger sein als der Prototyp.
  rahmen.addEventListener('load', () => {
    rahmen.contentDocument?.documentElement.style.setProperty('scrollbar-color', '#8A969D transparent');
  });

  const passeAn = (): void => {
    const alsHandy = handy.getAttribute('aria-pressed') === 'true';
    const platz = schirm.clientWidth;
    // Auf einem Handy gibt es nichts zu verkleinern, dort füllt der Prototyp die Breite.
    const breite = platz < 600 ? platz : alsHandy ? HANDY_BREITE : PC_BREITE;
    const faktor = Math.min(1, platz / breite);
    rahmen.style.width = `${breite}px`;
    rahmen.style.height = `${schirm.clientHeight / faktor}px`;
    rahmen.style.transform = `scale(${faktor})`;
    rahmen.style.marginLeft = `${(platz - breite * faktor) / 2}px`;
  };

  for (const knopf of [pc, handy]) {
    knopf.addEventListener('click', () => {
      pc.setAttribute('aria-pressed', String(knopf === pc));
      handy.setAttribute('aria-pressed', String(knopf === handy));
      passeAn();
    });
  }
  // replace, damit die Zurück-Taste nicht im Fenster hängen bleibt
  fenster.querySelector('.fenster-neu')!.addEventListener('click', () => rahmen.contentWindow?.location.replace(adresse));

  bild.before(fenster, text);
  bild.classList.add('im-fenster');
  new ResizeObserver(passeAn).observe(schirm);

  // Geladen wird erst, wenn das Projekt vorne steht und fast zu sehen ist.
  const akte = bild.closest('article')!;
  let nahe = false;
  const lade = (): void => {
    if (nahe && akte.classList.contains('vorne') && !rahmen.src) {
      rahmen.src = adresse;
    }
  };
  new IntersectionObserver(
    ([eintrag]) => {
      nahe = eintrag.isIntersecting;
      lade();
    },
    { rootMargin: '400px' },
  ).observe(schirm);
  new MutationObserver(lade).observe(akte, { attributeFilter: ['class'] });
}

export function starteFenster(): void {
  for (const prototyp of PROTOTYPEN) {
    const bild = document.querySelector<HTMLElement>(`#${prototyp.id} figure`);
    if (bild) {
      baueFenster(bild, prototyp);
    }
  }
}
