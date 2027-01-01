import { useEffect, useState } from 'react';
import { StoreProvider, useStore } from './data/store';
import { UiProvider } from './components/ui';
import { IcoDiploma, IcoInstellingen, IcoLeerlingen, IcoMatrix, IcoVandaag } from './components/iconen';
import { useRoute, type Route } from './lib/route';
import { cx } from './lib/util';
import { Vandaag } from './pages/Vandaag';
import { Leerlingen } from './pages/Leerlingen';
import { LeerlingProfiel } from './pages/LeerlingProfiel';
import { LeerlingFormulier } from './pages/LeerlingFormulier';
import { Groepsmatrix } from './pages/Groepsmatrix';
import { SjabloonBewerken, Sjablonen } from './pages/Sjablonen';
import { Instellingen } from './pages/Instellingen';
import { Rapport } from './pages/Rapport';
import { Collegas } from './pages/Collegas';

const TABS = [
  { href: '#vandaag', label: 'Vandaag', Ico: IcoVandaag, paginas: ['vandaag'] },
  { href: '#leerlingen', label: 'Leerlingen', Ico: IcoLeerlingen, paginas: ['leerlingen', 'leerling', 'nieuw', 'bewerk', 'collegas'] },
  { href: '#matrix', label: 'Groep', Ico: IcoMatrix, paginas: ['matrix'] },
  { href: '#sjablonen', label: "Diploma's", Ico: IcoDiploma, paginas: ['sjablonen', 'sjabloon'] },
  { href: '#instellingen', label: 'Export', Ico: IcoInstellingen, paginas: ['instellingen', 'rapport'] },
] as const;

function Pagina({ route }: { route: Route }) {
  switch (route.pagina) {
    case 'leerlingen': return <Leerlingen />;
    case 'leerling': return <LeerlingProfiel key={route.id} id={route.id} />;
    case 'nieuw': return <LeerlingFormulier key="nieuw" />;
    case 'bewerk': return <LeerlingFormulier key={route.id} id={route.id} />;
    case 'matrix': return <Groepsmatrix />;
    case 'sjablonen': return <Sjablonen />;
    case 'sjabloon': return <SjabloonBewerken key={route.id} id={route.id} />;
    case 'instellingen': return <Instellingen />;
    case 'rapport': return <Rapport key={route.id} id={route.id} />;
    case 'collegas': return <Collegas />;
    default: return <Vandaag />;
  }
}

/** Past licht/donker toe. "Automatisch" volgt het thema van de omgeving of het systeem. */
function useThema() {
  const { data } = useStore();
  const keuze = data.instellingen.thema;
  const [systeemDonker, setSysteemDonker] = useState(false);
  useEffect(() => {
    const html = document.documentElement;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const bepaal = () => {
      const omgeving = html.getAttribute('data-theme');
      setSysteemDonker(omgeving ? omgeving === 'dark' : mq.matches);
    };
    bepaal();
    mq.addEventListener('change', bepaal);
    const obs = new MutationObserver(bepaal);
    obs.observe(html, { attributes: true, attributeFilter: ['data-theme'] });
    return () => {
      mq.removeEventListener('change', bepaal);
      obs.disconnect();
    };
  }, []);
  const donker = keuze === 'donker' || (keuze === 'auto' && systeemDonker);
  useEffect(() => {
    document.documentElement.classList.toggle('donker', donker);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', donker ? '#1b1f21' : '#ffc400');
  }, [donker]);
}

function Schil() {
  const route = useRoute();
  useThema();
  return (
    <div className="min-h-[100dvh] flex flex-col">
      <main>
        <Pagina route={route} />
      </main>
      <nav
        className="no-print order-first sticky top-0 z-40 bg-[#14181a]"
        aria-label="Hoofdmenu"
      >
        <div className="max-w-3xl mx-auto grid grid-cols-5">
          {TABS.map(({ href, label, Ico, paginas }) => {
            const actief = (paginas as readonly string[]).includes(route.pagina);
            return (
              <a
                key={href}
                href={href}
                aria-current={actief ? 'page' : undefined}
                className={cx(
                  'flex flex-col items-center justify-center gap-0.5 min-h-[52px] text-[12.5px] font-semibold transition relative',
                  actief ? 'text-[#ffc400]' : 'text-[#c9cfcc] hover:text-white',
                )}
              >
                {actief && <span className="absolute top-0 inset-x-3 h-1 bg-[#ffc400]" aria-hidden="true" />}
                <Ico size={20} strokeWidth={actief ? 2.4 : 2} />
                {label}
              </a>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <UiProvider>
        <Schil />
      </UiProvider>
    </StoreProvider>
  );
}
