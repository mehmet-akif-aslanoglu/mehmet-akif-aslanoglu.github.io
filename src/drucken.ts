// Knopf im Kopfblatt: öffnet den Druckdialog, dort kann man die Seite auch als PDF speichern.

export function starteDrucken(): void {
  const knopf = document.querySelector<HTMLButtonElement>('#drucken');
  // Manche Browser in Apps können nicht drucken, dort bleibt der Knopf versteckt.
  if (!knopf || typeof window.print !== 'function') return;

  knopf.addEventListener('click', () => window.print());
  knopf.hidden = false;
}
