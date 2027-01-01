// Beginstand en voorbeeldgroep.
(function (root) {
'use strict';
const types = () => ({
  pico: { naam: 'Pico', cap: 2, van: 0, tot: 0, max: 175 },
  bic: { naam: 'Bic', cap: 1, van: 30, tot: 65, max: 90 },
  kiel: { naam: 'Kielboot', cap: 4, van: 0, tot: 0, max: 0 },
  motor: { naam: 'Motorboot' },
});
const boat = (id, type, naam, x = {}) => Object.assign({ id, type, naam, kapot: false },
  type === 'motor' ? { plaatsen: 0, bemanning: '', plek: '', auto: true, rust: false } : type === 'kiel' ? { bemanning: '1 docent' } : {}, x);
const student = (id, naam, niveau, gewicht, voorkeur = '', samen = [], niet = []) =>
  ({ id, naam, niveau, gewicht, voorkeur, samen, niet, aanwezig: true });
const motors = () => [
  boat('m1', 'motor', 'Motorboot 1', { bemanning: 'Assistent 1', plek: 'Achteraan of voor anker', plaatsen: 4, rust: true }),
  boat('m2', 'motor', 'Motorboot 2', { bemanning: 'Ik en assistent 2', plek: 'Bij de groep', plaatsen: 2 }),
];
const base = () => ({
  v: 1, voorbeeld: false, types: types(),
  boats: [], students: [], opts: { niveau: 'mix', wind: false, zicht: 'alles' },
  draft: { les: null, plaats: {}, slot: {}, klok: { loopt: false, pauze: false, dag: '', tijd: {} } }, lessons: [],
});
const leeg = () => Object.assign(base(), { boats: motors() });
// Testgeval: 8 cursisten, 6 zeilboten, waarvan 1 kapot.
const voorbeeld = () => Object.assign(base(), {
  voorbeeld: true,
  boats: [
    boat('p1', 'pico', 'Pico 1'), boat('p2', 'pico', 'Pico 2'),
    boat('p3', 'pico', 'Pico 3', { kapot: true }), boat('p4', 'pico', 'Pico 4'),
    boat('b1', 'bic', 'Bic 1'), boat('b2', 'bic', 'Bic 2'), ...motors(),
  ],
  students: [
    student('s1', 'Sanne', 4, 50, 'bic'),
    student('s2', 'Daan', 1, 30, 'pico', ['s3']),
    student('s3', 'Noor', 3, 50, '', ['s2']),
    student('s4', 'Tijn', 4, 70, 'pico'),
    student('s5', 'Lotte', 1, 30, '', [], ['s6']),
    student('s6', 'Mees', 3, 50, 'bic'),
    student('s7', 'Fenna', 2, 30, 'bic'),
    student('s8', 'Bram', 1, 70, '', [], ['s4']),
  ],
});
// Eerste start in de samengevoegde app: een kleine vloot, de leerlingen komen uit Voortgang.
const start = () => Object.assign(base(), { groep: '*', profiel: {}, boats: [boat('p1', 'pico', 'Pico 1'), boat('p2', 'pico', 'Pico 2'), boat('p3', 'pico', 'Pico 3'),
  boat('p4', 'pico', 'Pico 4'), boat('b1', 'bic', 'Bic 1'), boat('b2', 'bic', 'Bic 2'), ...motors()] });
root.Data = { leeg, start, voorbeeld, boat, student, types };
})(typeof globalThis !== 'undefined' ? globalThis : this);
