// VitaLife, nachgebaut für die Website: anmelden, Werte eingeben, Verlauf ansehen.
// Alles bleibt im Arbeitsspeicher und ist nach dem Neuladen wieder weg.

// Blutdruck und Puls sind die Testwerte aus dem Diagramm des Originals, die Temperaturen sind erfunden.
const messungen = [
  { wann: '2026-01-11 02:30', puls: 120, sys: 120, dia: 89, temperatur: 36.6 },
  { wann: '2026-01-11 08:00', puls: 80, sys: 120, dia: 80, temperatur: 36.4 },
  { wann: '2026-01-30 08:39', puls: 80, sys: 120, dia: 80, temperatur: 36.8 },
  { wann: '2026-01-30 08:42', puls: 90, sys: 130, dia: 90, temperatur: 37.1 },
  { wann: '2026-01-30 08:43', puls: 70, sys: 135, dia: 80, temperatur: 36.7 },
];

const finde = (auswahl) => document.querySelector(auswahl);
const zweistellig = (zahl) => String(zahl).padStart(2, '0');

function zeigeSeite(name) {
  for (const seite of document.querySelectorAll('main section')) seite.hidden = seite.id !== name;
  finde('nav').hidden = name === 'anmeldung';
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

/** Zeichnet Linien über die letzten Messungen. Jede Linie: { feld, name, farbe }. */
function zeichne(ort, linien, schritt) {
  const schmal = innerWidth < 600;
  const [breite, hoehe] = schmal ? [360, 300] : [900, 400];
  const rand = { links: 44, rechts: 34, oben: 24, unten: 44 };
  const punkte = messungen.slice(schmal ? -4 : -7);
  const alle = punkte.flatMap((m) => linien.map(({ feld }) => m[feld]));
  const von = Math.floor(Math.min(...alle) / schritt) * schritt;
  const bis = Math.max(Math.ceil(Math.max(...alle) / schritt) * schritt, von + schritt);
  const x = (i) => rand.links + (i * (breite - rand.links - rand.rechts)) / Math.max(punkte.length - 1, 1);
  const y = (wert) => hoehe - rand.unten - ((wert - von) * (hoehe - rand.oben - rand.unten)) / (bis - von);
  const schreibe = (zahl) => String(Math.round(zahl * 10) / 10).replace('.', ',');

  let svg = '';
  for (let wert = von; wert <= bis + schritt / 2; wert += schritt) {
    svg += `<path d="M${rand.links} ${y(wert)}H${breite - rand.rechts}" stroke="#cfd8d8"/><text x="${rand.links - 8}" y="${y(wert) + 5}" text-anchor="end">${schreibe(wert)}</text>`;
  }
  punkte.forEach(({ wann }, i) => {
    const [datum, zeit] = wann.split(' ');
    const [, monat, tag] = datum.split('-');
    svg += `<path d="M${x(i)} ${rand.oben}V${hoehe - rand.unten}" stroke="#cfd8d8"/><text x="${x(i)}" y="${hoehe - 24}" text-anchor="middle">${tag}.${monat}.</text><text x="${x(i)}" y="${hoehe - 7}" text-anchor="middle">${zeit}</text>`;
  });
  for (const { feld, farbe } of linien) {
    let weg = '';
    punkte.forEach((m, i) => {
      const mitte = i && (x(i - 1) + x(i)) / 2;
      weg += i ? `C${mitte} ${y(punkte[i - 1][feld])} ${mitte} ${y(m[feld])} ${x(i)} ${y(m[feld])}` : `M${x(i)} ${y(m[feld])}`;
    });
    svg += `<path d="${weg}" fill="none" stroke="${farbe}" stroke-width="4"/>`;
  }
  // Gleiche Werte liegen übereinander, dann reicht eine Zahl.
  punkte.forEach((m, i) => {
    for (const wert of new Set(linien.map(({ feld }) => m[feld]))) {
      svg += `<circle cx="${x(i)}" cy="${y(wert)}" r="4" fill="#17293f"/><text class="wert" x="${x(i)}" y="${y(wert) - 9}" text-anchor="middle">${schreibe(wert)}</text>`;
    }
  });

  const letzte = punkte.at(-1);
  const kurz = linien.map(({ feld, name }) => `${name} ${schreibe(letzte[feld])}`).join(', ');
  const legende = linien.map(({ name, farbe }) => `<li><span style="background:${farbe}"></span>${name}</li>`).join('');
  finde(ort).innerHTML = `<svg viewBox="0 0 ${breite} ${hoehe}" role="img" aria-label="Verlauf, letzte Messung: ${kurz}">${svg}</svg><ul class="legende">${legende}</ul>`;
}

function zeichneAlles() {
  zeichne('#kreislauf', [
    { feld: 'puls', name: 'Puls', farbe: '#e9b88f' },
    { feld: 'sys', name: 'Blutdruck (Sys)', farbe: '#7cc7ad' },
    { feld: 'dia', name: 'Blutdruck (Dia)', farbe: '#b83a86' },
  ], 10);
  zeichne('#temperatur', [{ feld: 'temperatur', name: 'Temperatur in °C', farbe: '#c4161c' }], 0.5);
}

for (const knopf of document.querySelectorAll('nav button')) {
  knopf.addEventListener('click', () => {
    finde('.meldung').textContent = '';
    zeigeSeite(knopf.dataset.seite);
  });
}

finde('#anmeldung form').addEventListener('submit', (ereignis) => {
  ereignis.preventDefault();
  zeigeSeite('eingabe');
});

finde('#eingabe form').addEventListener('submit', (ereignis) => {
  ereignis.preventDefault();
  const formular = ereignis.target;
  const { sys, dia, puls, temperatur, datum, zeit } = Object.fromEntries(new FormData(formular));
  const falsch = Number(sys) <= Number(dia);
  finde('.fehler').textContent = falsch ? 'Der obere Blutdruckwert muss höher sein als der untere.' : '';
  if (falsch) return;

  messungen.push({ wann: `${datum} ${zeit}`, puls: Number(puls), sys: Number(sys), dia: Number(dia), temperatur: Number(temperatur) });
  messungen.sort((a, b) => a.wann.localeCompare(b.wann));
  formular.reset();
  zeigeSeite('diagramm');
  finde('.meldung').textContent = 'Die Werte sind gespeichert.';
});

addEventListener('resize', () => {
  if (!finde('#diagramm').hidden) zeichneAlles();
});
