import Image from "next/image";
import Link from "next/link";
import type { PratoDoCardapio } from "@/lib/cardapio";
import { arquivos, formatarCm, formatarPreco } from "@/lib/formato";
import { Quantidade } from "./quantidade";

/** Acima desta largura o prato ocupa a linha toda no celular e o texto vai para baixo. */
const LADO_A_LADO_ATE_CM = 21;
const PIXELS = 720;

export function ItemDoCardapio({ restaurante, prato, prioridade }: { restaurante: string; prato: PratoDoCardapio; prioridade: boolean }) {
  const { larguraCm, profundidadeCm } = prato.medida;
  const pequeno = larguraCm <= LADO_A_LADO_ATE_CM;
  const f = PIXELS / Math.max(larguraCm, profundidadeCm);

  return (
    <li className={`group relative flex gap-5 sm:flex-col sm:justify-end ${pequeno ? "items-center sm:items-start" : "flex-col"}`}>
      <div className="shrink-0" style={{ width: `calc(var(--cm) * ${larguraCm})` }}>
        <Image
          src={arquivos(prato.slug).topo}
          alt=""
          width={Math.round(larguraCm * f)}
          height={Math.round(profundidadeCm * f)}
          sizes={`(min-width: 40rem) ${Math.round(larguraCm * 8.4)}px, ${Math.round((larguraCm / 37) * 100)}vw`}
          preload={prioridade}
          className="prato-sombra h-auto w-full transition-transform duration-500 ease-out group-hover:rotate-6"
        />
        <p className="cota mt-4 h-3">
          <span className="sr-only">Largura real: </span>
          {formatarCm(larguraCm)}
        </p>
      </div>
      <div className="flex min-w-0 flex-1 flex-col sm:w-full sm:flex-none">
        <h3 className="text-xl leading-tight font-bold tracking-tight text-balance">
          <Link href={`/${restaurante}/${prato.slug}`} className="after:absolute after:inset-0">
            {prato.nome}
          </Link>
        </h3>
        <p className={`mt-1 leading-snug text-tinta-suave ${pequeno ? "line-clamp-3" : "line-clamp-2"} sm:line-clamp-2`}>{prato.descricao}</p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p>
            <span className="text-lg font-semibold">{formatarPreco(prato.preco)}</span>
            <span className="block text-sm text-tinta-suave">Serve {prato.serve}</span>
          </p>
          <div className="relative z-10">
            <Quantidade restaurante={restaurante} slug={prato.slug} nome={prato.nome} />
          </div>
        </div>
      </div>
    </li>
  );
}
