import { useEffect, useState } from 'react';

// Eenvoudige hash-router. Alleen "#naam" (letters, cijfers, streepjes), zodat
// het ook werkt wanneer de app in een ingesloten frame draait.

export type Route =
  | { pagina: 'vandaag' }
  | { pagina: 'leerlingen' }
  | { pagina: 'leerling'; id: string }
  | { pagina: 'nieuw' }
  | { pagina: 'bewerk'; id: string }
  | { pagina: 'matrix' }
  | { pagina: 'sjablonen' }
  | { pagina: 'sjabloon'; id: string }
  | { pagina: 'instellingen' }
  | { pagina: 'collegas' }
  | { pagina: 'rapport'; id: string };

export function parseRoute(hash: string): Route {
  const h = hash.replace(/^#/, '');
  const m = (pre: string) => (h.startsWith(pre) ? h.slice(pre.length) : null);
  let id: string | null;
  if ((id = m('leerling-'))) return { pagina: 'leerling', id };
  if ((id = m('bewerk-'))) return { pagina: 'bewerk', id };
  if ((id = m('sjabloon-'))) return { pagina: 'sjabloon', id };
  if ((id = m('rapport-'))) return { pagina: 'rapport', id };
  switch (h) {
    case 'leerlingen':
    case 'nieuw':
    case 'matrix':
    case 'sjablonen':
    case 'instellingen':
    case 'collegas':
      return { pagina: h };
    default:
      return { pagina: 'vandaag' };
  }
}

export function hrefVan(r: Route): string {
  switch (r.pagina) {
    case 'leerling':
    case 'bewerk':
    case 'sjabloon':
    case 'rapport':
      return `#${r.pagina}-${r.id}`;
    default:
      return `#${r.pagina}`;
  }
}

export function ga(r: Route | string) {
  const h = typeof r === 'string' ? r : hrefVan(r);
  if (location.hash === h) return;
  location.hash = h;
}

export function terug(fallback: string) {
  // Binnen de app terug als er geschiedenis is, anders naar een vaste pagina.
  // Niet via history.back(): de andere onderdelen van de app delen dezelfde geschiedenis.
  pad.pop();
  const vorige = pad.pop();
  ga(vorige ?? fallback);
}

/** Bezochte pagina's binnen Voortgang, de huidige als laatste. */
const pad: string[] = [location.hash || '#vandaag'];

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseRoute(location.hash));
  useEffect(() => {
    const f = () => {
      if (pad.at(-1) !== location.hash) pad.push(location.hash);
      if (pad.length > 50) pad.shift();
      setRoute(parseRoute(location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  return route;
}
