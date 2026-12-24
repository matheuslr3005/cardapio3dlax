"use client";

import { useEffect, useState } from "react";

export function Categorias({ itens }: { itens: { id: string; nome: string }[] }) {
  const [ativa, setAtiva] = useState(itens[0].id);

  useEffect(() => {
    const observador = new IntersectionObserver(
      (entradas) => {
        const visivel = entradas.find((e) => e.isIntersecting);
        if (visivel) setAtiva(visivel.target.id);
      },
      { rootMargin: "-20% 0px -75% 0px" },
    );
    itens.forEach(({ id }) => {
      const secao = document.getElementById(id);
      if (secao) observador.observe(secao);
    });
    return () => observador.disconnect();
  }, [itens]);

  return (
    <nav aria-label="Categorias" className="sticky top-3 z-20 mx-auto w-fit max-w-[calc(100%-1.5rem)] overflow-x-auto rounded-full bg-noite p-1 shadow-[0_8px_24px_rgb(11_26_82/0.3)] [scrollbar-width:none]">
      <ul className="flex">
        {itens.map(({ id, nome }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={ativa === id ? "true" : undefined}
              className="flex h-11 items-center rounded-full px-3.5 text-[0.9375rem] font-semibold whitespace-nowrap text-espuma transition-colors aria-[current]:bg-sol aria-[current]:text-noite sm:px-5 sm:text-base"
            >
              {nome}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
