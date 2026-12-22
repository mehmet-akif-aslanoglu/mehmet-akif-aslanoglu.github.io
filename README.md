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

Umgesetzt habe ich die Seite mit Claude Code.
