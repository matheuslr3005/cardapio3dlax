import { z } from "zod";
import { pratosDe, type RestauranteDoCardapio } from "@/lib/cardapio";
import type { Comanda, Estado, Painel, PedidoEnviado } from "@/lib/estados";
import { podeMudar } from "@/lib/estados";
import { MAXIMO_POR_PRATO } from "@/lib/limites";

export type Consultar = (texto: string, valores: unknown[]) => Promise<Record<string, unknown>[]>;

const HORAS_MESA_ABERTA = 5;
/** Sem ninguém para liberar, um pedido de trote sai da fila sozinho. */
const HORAS_AGUARDANDO = 2;
const MAXIMO_AGUARDANDO = 3;
const MAXIMO_NA_COZINHA = 12;
const MINUTOS_ENCERRADO_VISIVEL = 30;

export const NovoPedido = z.object({
  id: z.uuid(),
  mesa: z.number().int().positive(),
  observacao: z.string().trim().max(300),
  itens: z
    .array(z.object({ slug: z.string().max(80), quantidade: z.number().int().min(1).max(MAXIMO_POR_PRATO) }))
    .min(1)
    .max(40),
  /** O total que o cliente viu na tela: se um preço mudou nesse meio-tempo, ele confirma antes. */
  totalCentavos: z.number().int().positive(),
});

export class PedidoRecusado extends Error {}

type Linha = {
  id: string;
  numero: string | number;
  mesa: number;
  estado: Estado;
  itens: PedidoEnviado["itens"];
  total_centavos: number;
  observacao: string;
  minutos: number;
};

const paraCliente = (l: Linha): PedidoEnviado => ({
  id: l.id,
  numero: Number(l.numero),
  mesa: l.mesa,
  estado: l.estado,
  itens: l.itens,
  totalCentavos: l.total_centavos,
});

const paraCozinha = (l: Linha): Comanda => ({ ...paraCliente(l), observacao: l.observacao, minutos: l.minutos });

const COLUNAS = "id, numero, mesa, estado, itens, total_centavos";
const AGUARDANDO_VALIDO = `(estado <> 'aguardando' or criado_em > now() - interval '${HORAS_AGUARDANDO} hours')`;

/** Nome e preço vêm sempre do cardápio, nunca do celular. */
function conferirItens(restaurante: RestauranteDoCardapio, novo: z.infer<typeof NovoPedido>) {
  if (novo.mesa > restaurante.mesas) throw new PedidoRecusado("Esta mesa não existe. Confira o número e tente de novo.");
  const cardapio = new Map(pratosDe(restaurante).map((p) => [p.slug, p]));
  const quantidades = new Map<string, number>();
  for (const { slug, quantidade } of novo.itens) quantidades.set(slug, (quantidades.get(slug) ?? 0) + quantidade);

  let totalCentavos = 0;
  const itens = [...quantidades].map(([slug, quantidade]) => {
    const prato = cardapio.get(slug);
    if (!prato) throw new PedidoRecusado("Um dos pratos saiu do cardápio. Confira o pedido e envie de novo.");
    if (prato.esgotado) throw new PedidoRecusado(`${prato.nome} acabou de esgotar. Confira o pedido e envie de novo.`);
    const precoCentavos = Math.round(prato.preco * 100);
    totalCentavos += precoCentavos * quantidade;
    return { slug, nome: prato.nome, quantidade, precoCentavos };
  });
  if (totalCentavos !== novo.totalCentavos) throw new PedidoRecusado("Um preço do cardápio mudou agora. Confira o novo total e envie de novo.");
  return { itens, totalCentavos };
}

export async function enviarPedido(consultar: Consultar, restaurante: RestauranteDoCardapio, novo: z.infer<typeof NovoPedido>) {
  let conferido: ReturnType<typeof conferirItens>;
  try {
    conferido = conferirItens(restaurante, novo);
  } catch (recusa) {
    // O pedido já pode ter entrado antes de o cardápio mudar, com a resposta perdida no wi-fi.
    const [existente] = await acompanhar(consultar, restaurante.slug, [novo.id]);
    if (existente) return existente;
    throw recusa;
  }
  const { itens, totalCentavos } = conferido;

  // Um comando só: mesa aberta manda direto para a cozinha (e renova o prazo); fechada, espera o garçom.
  const criados = await consultar(
    `with mesa_aberta as (
       update mesas set aberta_ate = now() + interval '${HORAS_MESA_ABERTA} hours'
       where restaurante = $2 and numero = $3 and aberta_ate > now()
       returning numero
     ), fila as (
       select count(*) filter (where estado = 'aguardando') as aguardando,
              count(*) filter (where estado <> 'aguardando') as na_cozinha
       from pedidos
       where restaurante = $2 and mesa = $3 and estado in ('aguardando', 'novo', 'preparando') and ${AGUARDANDO_VALIDO}
     )
     insert into pedidos (id, restaurante, mesa, estado, itens, observacao, total_centavos)
     select $1::uuid, $2, $3::int, case when exists (select 1 from mesa_aberta) then 'novo' else 'aguardando' end,
            $4::jsonb, $5, $6::int
     from fila
     where fila.aguardando < ${MAXIMO_AGUARDANDO} and fila.na_cozinha < ${MAXIMO_NA_COZINHA}
     on conflict (id) do nothing
     returning ${COLUNAS}`,
    [novo.id, restaurante.slug, novo.mesa, JSON.stringify(itens), novo.observacao, totalCentavos],
  );
  if (criados[0]) return paraCliente(criados[0] as Linha);

  // Nada criado: ou é reenvio (a resposta anterior se perdeu no wi-fi) ou a mesa passou do limite.
  const [existente] = await acompanhar(consultar, restaurante.slug, [novo.id]);
  if (existente) return existente;
  throw new PedidoRecusado("Esta mesa já tem pedidos esperando. Chame o garçom.");
}

/** Os ids são aleatórios e só o celular que pediu conhece os seus. */
export async function acompanhar(consultar: Consultar, restaurante: string, ids: string[]) {
  const linhas = await consultar(
    `select ${COLUNAS} from pedidos where restaurante = $1 and id = any($2::uuid[]) order by criado_em desc`,
    [restaurante, ids],
  );
  return linhas.map((l) => paraCliente(l as Linha));
}

export async function lerPainel(consultar: Consultar, restaurante: string): Promise<Painel> {
  const [linhas, mesas] = await Promise.all([
    consultar(
      `select ${COLUNAS}, observacao, floor(extract(epoch from now() - criado_em) / 60)::int as minutos
       from pedidos
       where restaurante = $1 and (
         (estado not in ('entregue', 'cancelado') and ${AGUARDANDO_VALIDO})
         or (estado = 'entregue' and atualizado_em > now() - interval '${MINUTOS_ENCERRADO_VISIVEL} minutes')
       )
       order by criado_em`,
      [restaurante],
    ),
    consultar("select numero from mesas where restaurante = $1 and aberta_ate > now() order by numero", [restaurante]),
  ]);
  return { comandas: linhas.map((l) => paraCozinha(l as Linha)), mesasAbertas: mesas.map((m) => Number(m.numero)) };
}

/** Exige o estado que a tela mostrava: com dois tablets abertos, o segundo toque não atropela o primeiro. */
export async function mudarEstado(consultar: Consultar, restaurante: string, id: string, de: Estado, para: Estado) {
  if (!podeMudar(de, para)) return false;
  const linhas = await consultar(
    "update pedidos set estado = $4, atualizado_em = now() where restaurante = $1 and id = $2::uuid and estado = $3 returning id",
    [restaurante, id, de, para],
  );
  return linhas.length === 1;
}

export async function liberarMesa(consultar: Consultar, restaurante: string, mesa: number) {
  await consultar(
    `with aberta as (
       insert into mesas (restaurante, numero, aberta_ate)
       values ($1, $2::int, now() + interval '${HORAS_MESA_ABERTA} hours')
       on conflict (restaurante, numero) do update set aberta_ate = excluded.aberta_ate
     )
     update pedidos set estado = 'novo', atualizado_em = now()
     where restaurante = $1 and mesa = $2::int and estado = 'aguardando' and ${AGUARDANDO_VALIDO}`,
    [restaurante, mesa],
  );
}

export async function fecharMesa(consultar: Consultar, restaurante: string, mesa: number) {
  await consultar("update mesas set aberta_ate = null where restaurante = $1 and numero = $2::int", [restaurante, mesa]);
}
