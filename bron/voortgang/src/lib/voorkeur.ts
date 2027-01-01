// Kleine voorkeuren die per apparaat onthouden worden (laatste filter, gekozen groep).
// Geen onderdeel van de back-up.

const SLEUTEL = 'zeilvoortgang:voorkeur';

type Voorkeuren = Record<string, string>;

function lees(): Voorkeuren {
  try {
    return JSON.parse(localStorage.getItem(SLEUTEL) || '{}');
  } catch {
    return {};
  }
}

const geheugen: Voorkeuren = lees();

export function voorkeur(k: string, standaard = ''): string {
  return geheugen[k] ?? standaard;
}

export function zetVoorkeur(k: string, v: string) {
  geheugen[k] = v;
  try {
    localStorage.setItem(SLEUTEL, JSON.stringify(geheugen));
  } catch {
    /* niet erg */
  }
}
