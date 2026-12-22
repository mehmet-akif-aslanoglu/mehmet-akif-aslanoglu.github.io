import { starteEkg } from './ekg-streifen.ts';
import { starteRegister } from './register.ts';

starteRegister();

// Das EKG misst sein Papier aus, dafür muss das CSS schon da sein. Ältere iPhones warten darauf nicht von selbst.
window.addEventListener('load', starteEkg);
