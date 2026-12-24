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
    <nav aria-label="Categorias" className="sticky top-0 z-20 -mx-5 overflow-x-auto bg-mesa/95 px-5 py-3 [scrollbar-width:none]">
      <ul className="flex gap-2">
        {itens.map(({ id, nome }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={ativa === id ? "true" : undefined}
              className="flex h-11 items-center rounded-full px-4 font-semibold whitespace-nowrap text-tinta-suave transition-colors aria-[current]:bg-tinta aria-[current]:text-mesa"
            >
              {nome}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
