import {
  createContext, useCallback, useContext, useEffect, useId, useRef, useState,
  type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes,
} from 'react';
import type { VoortgangStatus } from '../types';
import { STATUS_INFO, cx } from '../lib/util';
import { IcoCheck, IcoGolf, IcoSluit, IcoSter } from './iconen';

// ---------- Knoppen ----------

type Variant = 'primair' | 'secundair' | 'stil' | 'gevaar';

export function Knop({
  variant = 'secundair', klein, className, children, ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; klein?: boolean }) {
  return (
    <button
      type="button"
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl font-bold transition active:scale-[.98] disabled:opacity-40 disabled:pointer-events-none select-none',
        klein ? 'min-h-[38px] px-3 text-[15px]' : 'min-h-[48px] px-4 text-[16px]',
        variant === 'primair' && 'bg-zee text-zeeInk hover:opacity-90',
        variant === 'secundair' && 'bg-surface text-ink border-2 border-rand hover:bg-sunk',
        variant === 'stil' && 'text-ink hover:bg-sunk',
        variant === 'gevaar' && 'bg-red-600 text-white hover:bg-red-700',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

// ---------- Kaarten & kopjes ----------

/** Wit vlak voor formulieren en acties. Met `vlak` een gewone lijst met regels, zonder doos eromheen. */
export function Kaart({ vlak, className, children, ...rest }: React.HTMLAttributes<HTMLDivElement> & { vlak?: boolean }) {
  return (
    <div className={cx(vlak ? '-mx-4 border-t-2 border-t-rand border-b border-b-line' : 'bg-surface rounded-2xl border border-line', className)} {...rest}>
      {children}
    </div>
  );
}

export function SectieKop({ children, actie }: { children: ReactNode; actie?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 mt-7 mb-1.5">
      <h2 className="kopje">{children}</h2>
      {actie}
    </div>
  );
}

export function Leeg({ titel, tekst, actie }: { titel: string; tekst?: string; actie?: ReactNode }) {
  return (
    <div className="text-center py-10 px-6">
      <p className="kopje">{titel}</p>
      {tekst && <p className="text-muted mt-1">{tekst}</p>}
      {actie && <div className="mt-4 flex justify-center">{actie}</div>}
    </div>
  );
}

// ---------- Status ----------

export const STATUS_KLEUR: Record<VoortgangStatus, string> = {
  0: 'bg-st0/15 text-muted border-st0/40',
  1: 'bg-st1 text-white border-st1',
  2: 'bg-st2 text-white border-st2',
  3: 'bg-st3 text-white border-st3',
};

export function StatusIcoon({ status, size = 16 }: { status: VoortgangStatus; size?: number }) {
  if (status === 3) return <IcoSter size={size} strokeWidth={2.5} />;
  if (status === 2) return <IcoCheck size={size} strokeWidth={3} />;
  if (status === 1) return <IcoGolf size={size} strokeWidth={3} />;
  return <span className="block rounded-full bg-current opacity-40" style={{ width: size * 0.35, height: size * 0.35 }} />;
}

export function StatusLabel({ status, klein }: { status: VoortgangStatus; klein?: boolean }) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-lg border font-semibold whitespace-nowrap',
        klein ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-[13px]',
        STATUS_KLEUR[status],
      )}
    >
      <StatusIcoon status={status} size={klein ? 12 : 14} />
      {STATUS_INFO[status].kort}
    </span>
  );
}

/** Vier grote knoppen om één onderdeel te beoordelen. */
export function StatusKiezer({
  waarde, onKies, compact,
}: { waarde: VoortgangStatus; onKies: (s: VoortgangStatus) => void; compact?: boolean }) {
  return (
    <div className="grid grid-cols-4 gap-1.5" role="radiogroup">
      {([0, 1, 2, 3] as VoortgangStatus[]).map((s) => {
        const actief = waarde === s;
        return (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={actief}
            aria-label={STATUS_INFO[s].lang}
            title={STATUS_INFO[s].lang}
            onClick={() => onKies(s)}
            className={cx(
              'flex flex-col items-center justify-center gap-0.5 rounded-xl border-2 font-semibold transition',
              compact ? 'min-h-[46px] text-[13px]' : 'min-h-[54px] text-[14px]',
              actief ? STATUS_KLEUR[s] : 'border-line text-ink bg-surface hover:border-rand',
            )}
          >
            <StatusIcoon status={s} size={compact ? 14 : 16} />
            <span className="leading-tight">{STATUS_INFO[s].kort}</span>
          </button>
        );
      })}
    </div>
  );
}

// ---------- Voortgangsbalk ----------

export function Balk({ beheerst, oefenen, dik }: { beheerst: number; oefenen: number; dik?: boolean }) {
  return (
    <div
      className={cx('flex w-full overflow-hidden rounded-sm bg-st0/25', dik ? 'h-3.5' : 'h-2.5')}
      role="img"
      aria-label={`${beheerst}% beheerst, ${oefenen}% in ontwikkeling`}
    >
      <div className="bg-st2 transition-all" style={{ width: `${beheerst}%` }} />
      <div className="bg-st1 transition-all" style={{ width: `${oefenen}%` }} />
    </div>
  );
}

// ---------- Zeil ----------

/**
 * Een zeil dat zich van onder naar boven vult: groen is beheerst, oranje is in ontwikkeling.
 * Het percentage staat er altijd als cijfer naast.
 */
export function Zeil({ beheerst, oefenen = 0, size = 46 }: { beheerst: number; oefenen?: number; size?: number }) {
  const id = useId();
  const onder = 44;
  const hoogte = 42;
  const yB = onder - (hoogte * beheerst) / 100;
  const yO = Math.max(onder - hoogte, yB - (hoogte * oefenen) / 100);
  return (
    <svg width={size} height={(size * 52) / 46} viewBox="0 0 46 52" className="shrink-0" role="img" aria-label={`${beheerst}% beheerst, ${oefenen}% in ontwikkeling`}>
      <clipPath id={id}><path d="M12 2C30 14 40 30 42 44H12Z" /></clipPath>
      <g clipPath={`url(#${id})`}>
        <rect width="46" height="52" className="fill-doek" />
        <rect y={yO} width="46" height={yB - yO} className="fill-st1" />
        <rect y={yB} width="46" height={onder - yB} className="fill-st2" />
        <path d="M8 14 46 8M8 25 46 19M8 36 46 30" className="stroke-ink" strokeOpacity=".28" fill="none" />
      </g>
      <path d="M12 2C30 14 40 30 42 44H12Z" className="stroke-ink" fill="none" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M8.5 1V49M4 49H42" className="stroke-ink" fill="none" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

/** Percentage in de letter van een zeilnummer. */
export function Cijfer({ pct, className }: { pct: number; className?: string }) {
  return (
    <span className={cx('font-cijfer font-extrabold leading-none whitespace-nowrap text-right', className)}>
      {pct}<span className="text-[.45em] font-bold">%</span>
    </span>
  );
}

// ---------- Formulier ----------

export function Veld({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[15px] font-semibold mb-1.5">{label}</span>
      {children}
      {hint && <span className="block text-[13px] text-muted mt-1">{hint}</span>}
    </label>
  );
}

const invoerStijl =
  'w-full min-h-[48px] rounded-xl border-2 border-muted bg-surface px-3.5 text-[16px] text-ink placeholder:text-muted focus:border-accent focus:outline-none';

export function Invoer(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cx(invoerStijl, props.className)} />;
}
export function Keuze(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cx(invoerStijl, 'appearance-none bg-[length:18px] pr-9 kies-pijl', props.className)} />;
}
export function Tekstvak(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...props} className={cx(invoerStijl, 'py-3 leading-snug', props.className)} />;
}

/** Horizontale rij keuzechips, bijv. voor filters. */
export function Chips<T extends string>({
  opties, waarde, onKies,
}: { opties: { waarde: T; label: string; aantal?: number }[]; waarde: T; onKies: (w: T) => void }) {
  return (
    <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1">
      {opties.map((o) => (
        <button
          key={o.waarde}
          type="button"
          onClick={() => onKies(o.waarde)}
          className={cx(
            'shrink-0 min-h-[44px] px-3.5 rounded-lg border-2 text-[15px] font-semibold whitespace-nowrap transition',
            waarde === o.waarde ? 'bg-zee text-zeeInk border-zee' : 'bg-surface border-line text-ink hover:border-rand',
          )}
        >
          {o.label}
          {o.aantal !== undefined && <span className="ml-1.5 opacity-70">{o.aantal}</span>}
        </button>
      ))}
    </div>
  );
}

export function Segment<T extends string | number>({
  opties, waarde, onKies,
}: { opties: { waarde: T; label: ReactNode }[]; waarde: T; onKies: (w: T) => void }) {
  return (
    <div className="flex rounded-lg border-2 border-rand bg-surface overflow-hidden">
      {opties.map((o) => (
        <button
          key={String(o.waarde)}
          type="button"
          onClick={() => onKies(o.waarde)}
          className={cx(
            'flex-1 min-h-[44px] text-[15px] font-bold transition',
            waarde === o.waarde ? 'bg-zee text-zeeInk' : 'text-ink hover:bg-sunk',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ---------- Onderblad (bottom sheet) ----------

export function Blad({
  open, onSluit, titel, children, voet,
}: { open: boolean; onSluit: () => void; titel: string; children: ReactNode; voet?: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onSluit();
    window.addEventListener('keydown', k);
    const oud = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', k);
      document.body.style.overflow = oud;
    };
  }, [open, onSluit]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label={titel}>
      <div className="absolute inset-0 bg-black/45 animate-fade" onClick={onSluit} />
      <div className="relative w-full sm:max-w-lg max-h-[92dvh] flex flex-col bg-bg rounded-t-xl sm:rounded-2xl border-t-4 border-kop sm:border-4 animate-omhoog">
        <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3 border-b border-line">
          <h2 className="kopje">{titel}</h2>
          <button type="button" onClick={onSluit} className="w-11 h-11 -mr-2 grid place-items-center rounded-lg hover:bg-sunk" aria-label="Sluiten">
            <IcoSluit />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4 flex-1">{children}</div>
        {voet && <div className="px-5 py-3 border-t border-line pb-[max(12px,env(safe-area-inset-bottom))]">{voet}</div>}
      </div>
    </div>
  );
}

// ---------- Meldingen en bevestigen ----------

interface Melding {
  id: number;
  tekst: string;
  actie?: { label: string; doe: () => void };
}
interface Bevestiging {
  titel: string;
  tekst?: string;
  ja: string;
  gevaar?: boolean;
  klaar: (ok: boolean) => void;
}

interface UiCtx {
  meld: (tekst: string, actie?: Melding['actie']) => void;
  bevestig: (titel: string, opties?: { tekst?: string; ja?: string; gevaar?: boolean }) => Promise<boolean>;
}
const UiContext = createContext<UiCtx | null>(null);
export function useUi() {
  const c = useContext(UiContext);
  if (!c) throw new Error('useUi buiten UiProvider');
  return c;
}

export function UiProvider({ children }: { children: ReactNode }) {
  const [melding, setMelding] = useState<Melding | null>(null);
  const [bev, setBev] = useState<Bevestiging | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  const meld = useCallback<UiCtx['meld']>((tekst, actie) => {
    clearTimeout(timer.current);
    setMelding({ id: Date.now(), tekst, actie });
    timer.current = setTimeout(() => setMelding(null), actie ? 6000 : 2800);
  }, []);
  const bevestig = useCallback<UiCtx['bevestig']>(
    (titel, o) => new Promise((klaar) => setBev({ titel, tekst: o?.tekst, ja: o?.ja ?? 'OK', gevaar: o?.gevaar, klaar })),
    [],
  );
  const sluitBev = (ok: boolean) => {
    bev?.klaar(ok);
    setBev(null);
  };

  return (
    <UiContext.Provider value={{ meld, bevestig }}>
      {children}
      {melding && (
        <div className="fixed left-0 right-0 z-[60] flex justify-center px-4 pointer-events-none bottom-[calc(84px+env(safe-area-inset-bottom))]">
          <div key={melding.id} className="pointer-events-auto flex items-center gap-3 max-w-md w-full bg-[#14181a] text-white rounded-2xl border-2 border-[#ffc400] pl-4 pr-2 py-2 animate-omhoog">
            <span className="flex-1 text-[15px] py-1.5">{melding.tekst}</span>
            {melding.actie && (
              <button
                type="button"
                className="min-h-[40px] px-3 rounded-xl font-bold text-[#ffc400] hover:bg-white/10"
                onClick={() => {
                  melding.actie!.doe();
                  setMelding(null);
                }}
              >
                {melding.actie.label}
              </button>
            )}
          </div>
        </div>
      )}
      <Blad
        open={!!bev}
        onSluit={() => sluitBev(false)}
        titel={bev?.titel ?? ''}
        voet={
          <div className="flex gap-2">
            <Knop className="flex-1" onClick={() => sluitBev(false)}>Annuleren</Knop>
            <Knop className="flex-1" variant={bev?.gevaar ? 'gevaar' : 'primair'} onClick={() => sluitBev(true)}>
              {bev?.ja}
            </Knop>
          </div>
        }
      >
        <p className="text-[15px]">{bev?.tekst}</p>
      </Blad>
    </UiContext.Provider>
  );
}
