// Markiert im Register die Karte des Abschnitts, der gerade zu sehen ist.

function istZuSehen(karte: HTMLAnchorElement): boolean {
  const abschnitt = document.querySelector(karte.hash);
  return abschnitt !== null && abschnitt.getBoundingClientRect().top >= 0;
}

function findeAktiveKarte(karten: HTMLAnchorElement[]): HTMLAnchorElement {
  // Ganz unten sind die Blätter zu kurz, um bis zur Leselinie zu kommen.
  // Dort gilt die angeklickte Karte, wenn ihr Blatt zu sehen ist, sonst die letzte.
  const nochZuScrollen = document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
  if (window.scrollY > 0 && nochZuScrollen < 2) {
    const angeklickt = karten.find((karte) => karte.hash === location.hash);
    return angeklickt && istZuSehen(angeklickt) ? angeklickt : karten[karten.length - 1];
  }

  // Ein Abschnitt ist aktiv, sobald seine Oberkante im oberen Drittel des Fensters steht.
  const leselinie = window.innerHeight / 3;
  let aktiveKarte = karten[0];
  for (const karte of karten) {
    const abschnitt = document.querySelector(karte.hash);
    if (abschnitt && abschnitt.getBoundingClientRect().top <= leselinie) {
      aktiveKarte = karte;
    }
  }
  return aktiveKarte;
}

function markiere(karten: HTMLAnchorElement[]): void {
  const aktiveKarte = findeAktiveKarte(karten);
  for (const karte of karten) {
    if (karte === aktiveKarte) {
      karte.setAttribute('aria-current', 'true');
    } else {
      karte.removeAttribute('aria-current');
    }
  }
}

export function starteRegister(): void {
  const karten = [...document.querySelectorAll<HTMLAnchorElement>('.register a')];

  window.addEventListener('scroll', () => markiere(karten), { passive: true });
  window.addEventListener('resize', () => markiere(karten));
  window.addEventListener('hashchange', () => markiere(karten)); // ganz unten scrollt ein Klick nichts mehr
  markiere(karten);
}
