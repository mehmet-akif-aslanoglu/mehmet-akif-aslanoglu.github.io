# Akte: Mehmet Akif Aslanoglu

Meine persönliche Website, aufgebaut wie eine Patientenakte.

## Lokal starten

Dafür muss Node.js installiert sein.

```sh
npm install
npm run dev
```

## Wie das EKG entsteht

Die Kurve ist synthetisch und wird im Browser berechnet. Jede Welle (P, Q, R, S und T) ist eine Gaußkurve mit eigener Höhe, Lage und Breite, zusammen ergeben sie einen Herzschlag. Schlägt das Herz schneller, rückt die T-Welle näher an die R-Zacke: Nach Bazett wächst die QT-Zeit mit der Wurzel des Schlagabstands.

Gemessen bei 72 Schlägen pro Minute:

| Abschnitt | Dauer |
|---|---|
| P | 99 ms |
| PQ | 160 ms |
| QRS | 95 ms |
| QT | 381 ms |

Die QTc-Zeit liegt zwischen 50 und 120 Schlägen pro Minute bei 409 bis 431 ms.

Der Maßstab ist der übliche: 25 mm pro Sekunde und 10 mm pro Millivolt. Die Berechnung steht in `src/ekg.ts`, das Zeichnen in `src/ekg-streifen.ts`.

## Wie die Schublade funktioniert

Die Projekte stehen als Akten hintereinander. Ein Klick auf eine hintere Akte holt sie nach vorne, die davor wandern nach hinten. Die Texte stehen in `index.html`, `src/schublade.ts` baut daraus die Akten. Ohne JavaScript und im Ausdruck stehen die Projekte einfach untereinander.

Umgesetzt habe ich die Seite mit Claude Code.

## Prototypen im Fenster

In jeder Akte läuft ein Prototyp in einem Fenster (`src/fenster.ts`, fertige Dateien in `public/prototypen`). Geladen wird er erst, wenn die Akte vorne steht.

- **PrioDrop:** das echte [Frontend](https://github.com/PrioDrop/PrioDrop_Frontend) unseres Teams. Für das Fenster geändert: Schriften ohne Google, Start beim Chefarzt, schmale Ansicht, und die Uhr beginnt am 28. November 2026, weil die Testtermine Anfang Dezember liegen.
- **LabExplain:** Laborwerte und Rechner aus dem echten Frontend unseres Teams. Die Datenbank gibt es nicht mehr, die Daten sind nachgestellt. Referenzbereiche für Erwachsene von [gesundheit.gv.at](https://www.gesundheit.gv.at/labor/laborwerte.html), abgelesen am 25. Dezember 2026.
- **VitaLife:** für diese Seite nachgebaut. Logo, Farben, Diagramme und Testwerte wie im Original, Anmeldung und Eingabe nach der Spezifikation.
