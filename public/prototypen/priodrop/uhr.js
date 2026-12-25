// Die Testtermine liegen Anfang Dezember 2026. Darum beginnt die Uhr hier immer am 28. November 2026 um 8 Uhr.
(() => {
  const Echt = Date;
  const versatz = new Echt(2026, 10, 28, 8).getTime() - Echt.now();
  window.Date = class extends Echt {
    constructor(...a) {
      if (a.length) super(...a);
      else super(Echt.now() + versatz);
    }
    static now() {
      return Echt.now() + versatz;
    }
  };
})();
