// Knopf ganz unten: öffnet den Druckdialog, dort kann man die Seite auch als PDF speichern.

export function starteDrucken(): void {
  // Manche Browser in Apps können nicht drucken, dort fallen Blatt und Reiter weg.
  if (typeof window.print !== 'function') {
    for (const element of document.querySelectorAll('.nur-mit-js')) {
      element.remove();
    }
    return;
  }
  document.querySelector('#drucken')?.addEventListener('click', () => window.print());
}
