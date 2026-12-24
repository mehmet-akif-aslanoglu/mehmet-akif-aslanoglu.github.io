import { starteDrucken } from './drucken.ts';
import { starteEkg } from './ekg-streifen.ts';
import { starteRegister } from './register.ts';
import { starteSchublade } from './schublade.ts';

starteSchublade(); // vor dem Register, weil sich dadurch die Höhe der Seite ändert
starteRegister();
starteDrucken();

// Das EKG misst sein Papier aus, dafür muss das CSS schon da sein. Ältere iPhones warten darauf nicht von selbst.
const css = document.querySelector<HTMLLinkElement>('link[rel="stylesheet"]');
if (css && !css.sheet) {
  css.addEventListener('load', starteEkg);
} else {
  starteEkg();
}
