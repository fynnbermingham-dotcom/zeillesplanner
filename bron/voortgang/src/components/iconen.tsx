import type { SVGProps } from 'react';

// Kleine set lijn-iconen (24×24, stroke), zodat er geen externe iconenbibliotheek nodig is.

type P = SVGProps<SVGSVGElement> & { size?: number };

function Basis({ size = 22, children, ...rest }: P & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const IcoVandaag = (p: P) => (
  <Basis {...p}>
    <path d="M12 3v2M5.6 5.6l1.4 1.4M3 12h2M18.4 5.6 17 7M21 12h-2" />
    <path d="M7 12a5 5 0 0 1 10 0" />
    <path d="M2 16c2 0 2.5 1.5 5 1.5S9.5 16 12 16s2.5 1.5 5 1.5S19.5 16 22 16" />
    <path d="M2 20c2 0 2.5 1.5 5 1.5S9.5 20 12 20s2.5 1.5 5 1.5S19.5 20 22 20" />
  </Basis>
);
export const IcoLeerlingen = (p: P) => (
  <Basis {...p}>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
    <path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5" />
  </Basis>
);
export const IcoMatrix = (p: P) => (
  <Basis {...p}>
    <rect x="3" y="3" width="7" height="7" rx="1.5" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" />
    <path d="m14.5 17.5 2 2 4-4" />
  </Basis>
);
export const IcoDiploma = (p: P) => (
  <Basis {...p}>
    <path d="M12 2.5 3 7l9 4.5L21 7z" />
    <path d="M7 9.2v5.3c0 1.4 2.2 3 5 3s5-1.6 5-3V9.2" />
    <path d="M21 7v6" />
  </Basis>
);
export const IcoInstellingen = (p: P) => (
  <Basis {...p}>
    <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" />
    <circle cx="16" cy="6" r="2" />
    <circle cx="10" cy="12" r="2" />
    <circle cx="18" cy="18" r="2" />
  </Basis>
);
export const IcoPlus = (p: P) => (
  <Basis {...p}>
    <path d="M12 5v14M5 12h14" />
  </Basis>
);
export const IcoTerug = (p: P) => (
  <Basis {...p}>
    <path d="m15 18-6-6 6-6" />
  </Basis>
);
export const IcoVerder = (p: P) => (
  <Basis {...p}>
    <path d="m9 18 6-6-6-6" />
  </Basis>
);
export const IcoZoek = (p: P) => (
  <Basis {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </Basis>
);
export const IcoNotitie = (p: P) => (
  <Basis {...p}>
    <path d="M6 3h9l4 4v14H6z" />
    <path d="M14 3v5h5M9 12h7M9 16h5" />
  </Basis>
);
export const IcoPrinter = (p: P) => (
  <Basis {...p}>
    <path d="M6 9V3h12v6" />
    <rect x="3" y="9" width="18" height="8" rx="2" />
    <path d="M6 14h12v7H6z" />
  </Basis>
);
export const IcoKopie = (p: P) => (
  <Basis {...p}>
    <rect x="8" y="8" width="13" height="13" rx="2" />
    <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
  </Basis>
);
export const IcoDownload = (p: P) => (
  <Basis {...p}>
    <path d="M12 3v12M7 10l5 5 5-5M4 21h16" />
  </Basis>
);
export const IcoUpload = (p: P) => (
  <Basis {...p}>
    <path d="M12 21V9M7 14l5-5 5 5M4 3h16" />
  </Basis>
);
export const IcoPrullenbak = (p: P) => (
  <Basis {...p}>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
  </Basis>
);
export const IcoPotlood = (p: P) => (
  <Basis {...p}>
    <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" />
    <path d="m13.5 6.5 4 4" />
  </Basis>
);
export const IcoWind = (p: P) => (
  <Basis {...p}>
    <path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7" />
  </Basis>
);
export const IcoLetOp = (p: P) => (
  <Basis {...p}>
    <path d="M12 3 2 21h20z" />
    <path d="M12 10v5M12 18h0" />
  </Basis>
);
export const IcoGolf = (p: P) => (
  <Basis {...p}>
    <path d="M3 14c3-6 6-6 9-2s6 4 9-2" />
  </Basis>
);
export const IcoCheck = (p: P) => (
  <Basis {...p}>
    <path d="m5 12 5 5L20 7" />
  </Basis>
);
export const IcoSter = (p: P) => (
  <Basis {...p}>
    <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z" />
  </Basis>
);
export const IcoTelefoon = (p: P) => (
  <Basis {...p}>
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
  </Basis>
);
export const IcoDelen = (p: P) => (
  <Basis {...p}>
    <path d="M12 3v13M7 8l5-5 5 5" />
    <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
  </Basis>
);
export const IcoSluit = (p: P) => (
  <Basis {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Basis>
);
export const IcoBoot = (p: P) => (
  <Basis {...p}>
    <path d="M12 2v15M12 3l7 12h-7M11 5 5 15h6" />
    <path d="M3 18h18l-2 3H5z" />
  </Basis>
);
export const IcoOmhoog = (p: P) => (
  <Basis {...p}>
    <path d="m18 15-6-6-6 6" />
  </Basis>
);
export const IcoOmlaag = (p: P) => (
  <Basis {...p}>
    <path d="m6 9 6 6 6-6" />
  </Basis>
);
