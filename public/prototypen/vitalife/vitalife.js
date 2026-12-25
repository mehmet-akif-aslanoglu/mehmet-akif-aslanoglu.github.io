// VitaLife, nachgebaut für die Website: anmelden, Werte eingeben, Verlauf ansehen.
// Alles bleibt im Arbeitsspeicher und ist nach dem Neuladen wieder weg.

// Die Testwerte aus den Diagrammen des Originals.
const testwerte = [
  { wann: '2026-01-11 02:30:42', puls: 120, sys: 120, dia: 89, temperatur: 36 },
  { wann: '2026-01-11 08:00:56', puls: 80, sys: 120, dia: 80, temperatur: 36 },
  { wann: '2026-01-30 08:39:31', puls: 80, sys: 120, dia: 80, temperatur: 36 },
  { wann: '2026-01-30 08:42:27', puls: 90, sys: 130, dia: 90, temperatur: 36 },
  { wann: '2026-01-30 08:43:39', puls: 70, sys: 135, dia: 80, temperatur: 37 },
];
const konten = new Map([['demo', { passwort: 'demo', messungen: testwerte }]]);
let messungen = testwerte;

const finde = (auswahl) => document.querySelector(auswahl);
const zweistellig = (zahl) => String(zahl).padStart(2, '0');

function zeigeSeite(name) {
  for (const seite of document.querySelectorAll('main section')) seite.hidden = seite.id !== name;
  finde('nav').hidden = name === 'anmeldung' || name === 'registrierung';
  for (const knopf of document.querySelectorAll('nav button')) {
    knopf.toggleAttribute('aria-current', knopf.dataset.seite === name);
  }
  if (name === 'eingabe') {
    const jetzt = new Date();
    const felder = finde('#eingabe form').elements;
    felder.datum.value = [jetzt.getFullYear(), zweistellig(jetzt.getMonth() + 1), zweistellig(jetzt.getDate())].join('-');
    felder.zeit.value = `${zweistellig(jetzt.getHours())}:${zweistellig(jetzt.getMinutes())}`;
  }
  if (name === 'diagramm') zeichneAlles();
  scrollTo(0, 0);
}

/** Zeichnet Linien über die letzten Messungen. Jede Linie: { feld, name, farbe, punkt }. */
function zeichne(ort, linien, feinsterSchritt) {
  if (!messungen.length) {
    finde(ort).innerHTML = '<p>Noch keine Werte eingetragen.</p>';
    return;
  }
  const schmal = innerWidth < 600;
  const [breite, hoehe] = schmal ? [360, 300] : [900, 440];
  const rand = schmal ? { links: 48, rechts: 40, oben: 24, unten: 44 } : { links: 76, rechts: 76, oben: 24, unten: 32 };
  const punkte = messungen.slice(schmal ? -4 : -6);
  const alle = punkte.flatMap((m) => linien.map(({ feld }) => m[feld]));
  const [kleinster, groesster] = [Math.min(...alle), Math.max(...alle)];
  // So fein wie im Original, bei großen Unterschieden gröber.
  const schritt = [1, 2, 5, 10, 20].map((mal) => mal * feinsterSchritt).find((s) => (groesster - kleinster) / s <= 10);
  const von = Math.floor(kleinster / schritt + 1e-6) * schritt;
  const bis = Math.max(Math.ceil(groesster / schritt - 1e-6) * schritt, von + schritt);
  const x = (i) => rand.links + (i * (breite - rand.links - rand.rechts)) / Math.max(punkte.length - 1, 1);
  const y = (wert) => hoehe - rand.unten - ((wert - von) * (hoehe - rand.oben - rand.unten)) / (bis - von);

  let svg = '';
  for (let wert = von; wert <= bis + schritt / 2; wert += schritt) {
    svg += `<path d="M${rand.links - 6} ${y(wert)}H${breite - rand.rechts}" stroke="#d3d9da"/><text x="${rand.links - 10}" y="${y(wert) + 5}" text-anchor="end">${wert.toFixed(schritt < 1 ? 1 : 0)}</text>`;
  }
  punkte.forEach(({ wann }, i) => {
    const zeilen = schmal ? [wann.slice(5, 10), wann.slice(11, 16)] : [wann];
    svg += `<path d="M${x(i)} ${rand.oben}V${hoehe - rand.unten + 6}" stroke="${i ? '#d3d9da' : '#aab2b5'}"/>`;
    zeilen.forEach((zeile, n) => {
      svg += `<text x="${x(i)}" y="${hoehe - rand.unten + 22 + n * 17}" text-anchor="middle">${zeile}</text>`;
    });
  });
  // Leicht geschwungen: an jedem Punkt zeigt die Linie ein wenig zu den Nachbarn, aber nie aus dem Diagramm heraus.
  for (const { feld, farbe } of [...linien].reverse()) {
    const stellen = punkte.map((m, i) => [x(i), y(m[feld])]);
    const zug = (i, seite) => {
      const [a, b] = [stellen[Math.max(i - 1, 0)], stellen[Math.min(i + 1, stellen.length - 1)]];
      const hoch = stellen[i][1] + seite * 0.1 * (b[1] - a[1]);
      return `${stellen[i][0] + seite * 0.1 * (b[0] - a[0])} ${Math.min(Math.max(hoch, y(bis)), y(von))}`;
    };
    const weg = stellen.map((p, i) => (i ? `C${zug(i - 1, 1)} ${zug(i, -1)} ${p.join(' ')}` : `M${p.join(' ')}`)).join('');
    svg += `<path d="${weg}" fill="none" stroke="${farbe}" stroke-width="3.5"/>`;
  }
  // Gleiche Werte liegen übereinander, dann reicht eine Zahl.
  punkte.forEach((m, i) => {
    const werte = new Map([...linien].reverse().map(({ feld, punkt }) => [m[feld], punkt]));
    for (const [wert, punkt] of werte) {
      svg += `<circle cx="${x(i)}" cy="${y(wert)}" r="4.5" fill="${punkt}"/><text class="wert" x="${x(i)}" y="${y(wert) - 9}" text-anchor="middle">${wert}</text>`;
    }
  });

  const letzte = punkte.at(-1);
  const kurz = linien.map(({ feld, name }) => `${name} ${letzte[feld]}`).join(', ');
  const legende = linien.map(({ name, farbe }) => `<li><span style="background:${farbe}"></span>${name}</li>`).join('');
  finde(ort).innerHTML = `<svg viewBox="0 0 ${breite} ${hoehe}" role="img" aria-label="Verlauf, letzte Messung: ${kurz}">${svg}</svg><ul class="legende">${legende}</ul>`;
}

function zeichneAlles() {
  zeichne('#kreislauf', [
    { feld: 'puls', name: 'Puls', farbe: '#eed2bb', punkt: '#3f69b0' },
    { feld: 'sys', name: 'Blutdruck (Sys)', farbe: '#9ad6bd', punkt: '#c0695c' },
    { feld: 'dia', name: 'Blutdruck (Dia)', farbe: '#bc3d8a', punkt: '#5e7f6d' },
  ], 10);
  zeichne('#temperatur', [{ feld: 'temperatur', name: 'Temperatur', farbe: '#ebc7af', punkt: '#8a3f8c' }], 0.1);
}

for (const knopf of document.querySelectorAll('[data-seite]')) {
  knopf.addEventListener('click', () => {
    finde('.meldung').textContent = '';
    zeigeSeite(knopf.dataset.seite);
  });
}

// Anmelden und Registrieren. Die Konten gibt es nur bis zum Neuladen.
for (const seite of ['anmeldung', 'registrierung']) {
  finde(`#${seite} form`).addEventListener('submit', (ereignis) => {
    ereignis.preventDefault();
    const { name, passwort } = Object.fromEntries(new FormData(ereignis.target));
    const neu = seite === 'registrierung';
    const konto = konten.get(name);
    const falsch = neu ? konto : konto?.passwort !== passwort;
    const text = neu ? 'Diesen Benutzernamen gibt es schon.' : 'Benutzername oder Passwort stimmt nicht.';
    finde(`#${seite} .fehler`).textContent = falsch ? text : '';
    if (falsch) return;

    if (neu) konten.set(name, { passwort, messungen: [] });
    messungen = konten.get(name).messungen;
    ereignis.target.reset();
    zeigeSeite('eingabe');
  });
}

finde('#eingabe form').addEventListener('submit', (ereignis) => {
  ereignis.preventDefault();
  const formular = ereignis.target;
  const { sys, dia, puls, temperatur, datum, zeit } = Object.fromEntries(new FormData(formular));
  const falsch = Number(sys) <= Number(dia);
  finde('#eingabe .fehler').textContent = falsch ? 'Der obere Blutdruckwert muss höher sein als der untere.' : '';
  if (falsch) return;

  messungen.push({ wann: `${datum} ${zeit}:00`, puls: Number(puls), sys: Number(sys), dia: Number(dia), temperatur: Number(temperatur) });
  messungen.sort((a, b) => a.wann.localeCompare(b.wann));
  formular.reset();
  zeigeSeite('diagramm');
  finde('.meldung').textContent = 'Die Werte sind gespeichert.';
});

addEventListener('resize', () => {
  if (!finde('#diagramm').hidden) zeichneAlles();
});
