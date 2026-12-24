import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import type { CorDaMarca } from "@/lib/cardapio";
import { Logo } from "@/marca/logo";

/** Cabeçalho das telas internas: volta ao cardápio e assina com o logo. */
export function Topo({ restaurante, cor }: { restaurante: string; cor: CorDaMarca }) {
  return (
    <header data-cor={cor} className="flex h-17 items-center justify-between px-5 lg:px-10">
      <Link href={`/${restaurante}`} className="-ml-2 inline-flex h-11 items-center gap-2 rounded-full px-2 font-semibold">
        <ArrowLeftIcon size={22} weight="bold" aria-hidden />
        Cardápio
      </Link>
      <Logo className="h-10 w-auto" />
    </header>
  );
}
