import { z } from "zod";
import type { Area } from "@/lib/areas";
import type { RestauranteDoCardapio } from "@/lib/cardapio";
import type { Estado, ItemPedido } from "@/lib/estados";
import { MAXIMO_DE_MESAS, PRECO_MAXIMO_CENTAVOS } from "@/lib/limites";
import { resumir, type Vendas } from "@/lib/vendas";
import type { Consultar } from "./pedidos";

/** O movimento da madrugada conta no dia em que o restaurante abriu. */
const VIRADA_DO_DIA = "5 hours";

const COLUNA_DA_SENHA = { cozinha: "senha_da_cozinha", gestao: "senha_da_gestao" } as const satisfies Record<Area, string>;

export const MudancaNoPrato = z.object({
  nome: z.string().trim().min(1).max(80).optional(),
  descricao: z.string().trim().max(300).optional(),
  precoCentavos: z.number().int().positive().max(PRECO_MAXIMO_CENTAVOS).optional(),
  esgotado: z.boolean().optional(),
});

export const Mesas = z.object({ mesas: z.number().int().min(1).max(MAXIMO_DE_MESAS) });

type Ajuste = { prato: string; nome: string | null; descricao: string | null; preco_centavos: number | null; esgotado: boolean };

/** Junta o cardápio do arquivo com o que o dono mudou na gestão. */
export async function comAjustes(consultar: Consultar, base: RestauranteDoCardapio): Promise<RestauranteDoCardapio> {
  const [ajustes, [configuracao]] = await Promise.all([
    consultar("select prato, nome, descricao, preco_centavos, esgotado from ajustes_de_pratos where restaurante = $1", [base.slug]),
    consultar("select mesas from configuracoes where restaurante = $1", [base.slug]),
  ]);
  const porPrato = new Map((ajustes as Ajuste[]).map((a) => [a.prato, a]));
  return {
    ...base,
    mesas: Number(configuracao?.mesas ?? base.mesas),
    categorias: base.categorias.map((categoria) => ({
      ...categoria,
      pratos: categoria.pratos.map((prato) => {
        const ajuste = porPrato.get(prato.slug);
        if (!ajuste) return prato;
        return {
          ...prato,
          nome: ajuste.nome ?? prato.nome,
          descricao: ajuste.descricao ?? prato.descricao,
          preco: ajuste.preco_centavos === null ? prato.preco : ajuste.preco_centavos / 100,
          esgotado: ajuste.esgotado,
        };
      }),
    })),
  };
}

/** Só muda os campos enviados: marcar como esgotado não mexe no preço. */
export async function ajustarPrato(consultar: Consultar, restaurante: string, prato: string, mudanca: z.infer<typeof MudancaNoPrato>) {
  await consultar(
    `insert into ajustes_de_pratos as atual (restaurante, prato, nome, descricao, preco_centavos, esgotado)
     values ($1, $2, $3::text, $4::text, $5::int, coalesce($6::boolean, false))
     on conflict (restaurante, prato) do update set
       nome = coalesce($3::text, atual.nome),
       descricao = coalesce($4::text, atual.descricao),
       preco_centavos = coalesce($5::int, atual.preco_centavos),
       esgotado = coalesce($6::boolean, atual.esgotado)`,
    [restaurante, prato, mudanca.nome ?? null, mudanca.descricao ?? null, mudanca.precoCentavos ?? null, mudanca.esgotado ?? null],
  );
}

export async function definirMesas(consultar: Consultar, restaurante: string, mesas: number) {
  await consultar(
    "insert into configuracoes (restaurante, mesas) values ($1, $2::int) on conflict (restaurante) do update set mesas = excluded.mesas",
    [restaurante, mesas],
  );
}

export async function lerSenha(consultar: Consultar, restaurante: string, area: Area) {
  const [linha] = await consultar(`select ${COLUNA_DA_SENHA[area]} as senha from configuracoes where restaurante = $1`, [restaurante]);
  return (linha?.senha as string | null | undefined) ?? null;
}

export async function gravarSenha(consultar: Consultar, restaurante: string, area: Area, senhaEmbaralhada: string) {
  const coluna = COLUNA_DA_SENHA[area];
  await consultar(
    `insert into configuracoes (restaurante, ${coluna}) values ($1, $2) on conflict (restaurante) do update set ${coluna} = excluded.${coluna}`,
    [restaurante, senhaEmbaralhada],
  );
}

/** Sem `dia`, traz o dia de hoje no fuso do restaurante. */
export async function lerVendas(consultar: Consultar, restaurante: string, fuso: string, dia: string | null): Promise<Vendas> {
  const [linha] = await consultar(
    `with datas as (
       select ((now() at time zone $2) - interval '${VIRADA_DO_DIA}')::date as hoje
     ), escolhido as (
       select hoje, coalesce($3::date, hoje) as dia from datas
     )
     select hoje::text as hoje, dia::text as dia, coalesce((
       select jsonb_agg(jsonb_build_object(
         'numero', numero, 'mesa', mesa, 'estado', estado, 'itens', itens, 'totalCentavos', total_centavos,
         'hora', to_char(criado_em at time zone $2, 'HH24:MI')
       ) order by criado_em desc)
       from pedidos
       where restaurante = $1
         and criado_em >= (dia + interval '${VIRADA_DO_DIA}') at time zone $2
         and criado_em < (dia + interval '1 day' + interval '${VIRADA_DO_DIA}') at time zone $2
     ), '[]'::jsonb) as pedidos
     from escolhido`,
    [restaurante, fuso, dia],
  );
  type Pedido = { numero: number; mesa: number; estado: Estado; itens: ItemPedido[]; totalCentavos: number; hora: string };
  return resumir(linha.dia as string, linha.hoje as string, linha.pedidos as Pedido[]);
}
