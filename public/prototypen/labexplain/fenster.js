// Nur für das Fenster auf der Website: ein Testfall ist schon eingetragen, und das Ergebnis kommt ins Bild.
if (document.getElementById('measurement')) {
  const auswahl = document.getElementById('laborValue');
  new MutationObserver((_, waechter) => {
    if (auswahl.options.length < 2) return;
    waechter.disconnect();
    document.getElementById('ageGroup').value = '1';
    document.getElementById('gender').value = '1';
    auswahl.value = '7';
    document.getElementById('measurement').value = '35';
  }).observe(auswahl, { childList: true });

  document.querySelector('button.knopf').addEventListener('click', () => {
    const oben = document.getElementById('resultContainer').getBoundingClientRect().top + scrollY - 90;
    const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
    scrollTo({ top: oben, behavior: ruhig ? 'auto' : 'smooth' });
  });
} else {
  // Für die meisten Werte sind keine Ursachen und Empfehlungen erhalten. Leere Abschnitte bleiben weg.
  const original = openModal;
  openModal = (id) => {
    original(id);
    for (const typ of document.querySelectorAll('.ursache-box strong')) {
      typ.textContent = typ.textContent.replace('ERHOEHT', 'Erhöht').replace('ERNIEDRIGT', 'Erniedrigt');
    }
    for (const [feld, leer] of [['modalUrsachen', 'Keine Ursachen'], ['modalHandlungen', 'Keine Handlungsempfehlungen']]) {
      const teil = document.getElementById(feld);
      const fehlt = teil.textContent.startsWith(leer);
      teil.parentElement.hidden = fehlt;
      const strich = teil.parentElement.previousElementSibling;
      if (strich?.tagName === 'HR') strich.hidden = fehlt;
    }
  };
}
