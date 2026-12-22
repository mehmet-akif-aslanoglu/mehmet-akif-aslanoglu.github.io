// Markiert im Register die Karte des Abschnitts, der gerade zu sehen ist.

function findeAktiveKarte(karten: HTMLAnchorElement[]): HTMLAnchorElement {
  // Ganz unten gilt die letzte Karte. Ihr Blatt ist zu kurz, um bis zur Leselinie zu kommen.
  const nochZuScrollen = document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
  if (window.scrollY > 0 && nochZuScrollen < 2) {
    return karten[karten.length - 1];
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
  markiere(karten);
}
