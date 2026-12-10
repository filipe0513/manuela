import type { CSSProperties } from "react";

/** Desenhos do bosque do quarto da Manuela. Decorativos: ficam escondidos de leitores de tela. */
type Props = { className?: string; style?: CSSProperties };

const comum = { "aria-hidden": true, focusable: false } as const;

export function Cogumelo({ className = "", style }: Props) {
  return (
    <svg {...comum} viewBox="0 0 60 72" className={`ilustracao ${className}`} style={style}>
      <path d="M22 38C20 60 22 66 25 69H35C38 66 40 60 38 38Z" fill="#F3E3D0" />
      <path d="M4 36C4 12 18 4 30 4S56 12 56 36C56 40 52 41 48 41H12C8 41 4 40 4 36Z" fill="#C4352B" />
      <circle cx="18" cy="20" r="4" fill="#FBF5EE" />
      <circle cx="34" cy="14" r="3" fill="#FBF5EE" />
      <circle cx="43" cy="27" r="4.5" fill="#FBF5EE" />
      <circle cx="26" cy="31" r="2.6" fill="#FBF5EE" />
    </svg>
  );
}

export function Ramo({ className = "", style }: Props) {
  return (
    <svg {...comum} viewBox="0 0 70 120" className={`ilustracao ${className}`} style={style}>
      <path d="M35 118C34 80 38 40 44 4" stroke="#7d8a5f" strokeWidth="2" fill="none" strokeLinecap="round" />
      <g fill="#9DAA7E">
        <ellipse cx="24" cy="96" rx="14" ry="6" transform="rotate(-35 24 96)" />
        <ellipse cx="50" cy="78" rx="14" ry="6" transform="rotate(35 50 78)" />
        <ellipse cx="25" cy="58" rx="13" ry="5.5" transform="rotate(-38 25 58)" />
        <ellipse cx="54" cy="40" rx="13" ry="5.5" transform="rotate(38 54 40)" />
        <ellipse cx="32" cy="22" rx="11" ry="5" transform="rotate(-40 32 22)" />
      </g>
    </svg>
  );
}

export function Bolota({ className = "", style }: Props) {
  return (
    <svg {...comum} viewBox="0 0 40 50" className={`ilustracao ${className}`} style={style}>
      <path d="M20 28C12 28 8 36 14 44C17 48 23 48 26 44C32 36 28 28 20 28Z" fill="#D9A66B" />
      <path d="M6 28C6 16 14 12 20 12S34 16 34 28Z" fill="#8c6a47" />
      <path d="M20 12V5" stroke="#8c6a47" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
