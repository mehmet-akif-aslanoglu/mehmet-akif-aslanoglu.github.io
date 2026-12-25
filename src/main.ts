import { starteDemoPriodrop } from './demo-priodrop.ts';
import { starteDrucken } from './drucken.ts';
import { starteEkg } from './ekg-streifen.ts';
import { starteRegister } from './register.ts';
import { starteSchublade } from './schublade.ts';

starteDemoPriodrop();
starteSchublade(); // vor dem Register, weil sich dadurch die Höhe der Seite ändert
starteDrucken(); // auch vor dem Register, weil dabei ein Reiter wegfallen kann
starteRegister();

// Das EKG misst sein Papier aus, dafür muss das CSS schon da sein. Ältere iPhones warten darauf nicht von selbst.
const css = document.querySelector<HTMLLinkElement>('link[rel="stylesheet"]');
if (css && !css.sheet) {
  css.addEventListener('load', starteEkg);
} else {
  starteEkg();
}
