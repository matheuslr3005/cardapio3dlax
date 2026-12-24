import { useId } from "react";
import logo from "./logo.json";

type Disco = typeof logo.disco;

/** Prato, brasa e sol se pondo: a metade de cima é brasa, a de baixo são duas marolas. */
function DiscoDaMarca({ disco }: { disco: Disco }) {
  const id = useId();
  const { cx, cy, raio, marolas, ceu } = disco;
  return (
    <>
      <clipPath id={`${id}c`}>
        <circle cx={cx} cy={cy} r={raio} />
      </clipPath>
      <mask id={`${id}m`}>
        <circle cx={cx} cy={cy} r={raio} fill="#fff" />
        <path d={ceu} fill="#000" />
      </mask>
      <g clipPath={`url(#${id}c)`}>
        <circle cx={cx} cy={cy} r={raio} className="fill-brasa" mask={`url(#${id}m)`} />
        {marolas.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </>
  );
}

/** As letras já nascem sobre a onda; com `animado`, cada uma balança um instante depois da anterior. */
export function Logo({ animado = false, className }: { animado?: boolean; className?: string }) {
  const balanco = (i: number) =>
    animado ? { className: "animate-boiar [transform-box:fill-box] origin-bottom", style: { animationDelay: `${i * -0.35}s` } } : {};
  return (
    <svg viewBox={logo.viewBox} role="img" aria-label="Casa Marola" fill="currentColor" className={className}>
      <path d={logo.casa} />
      {logo.letras.slice(0, 3).map(({ d }, i) => (
        <path key={i} d={d} {...balanco(i)} />
      ))}
      <g {...balanco(3)}>
        <DiscoDaMarca disco={logo.disco} />
      </g>
      {logo.letras.slice(3).map(({ d }, i) => (
        <path key={i} d={d} {...balanco(i + 4)} />
      ))}
    </svg>
  );
}
