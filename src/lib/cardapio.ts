import { z } from "zod";
import medidasJson from "@/data/medidas.json";
import casaMarola from "@/data/restaurantes/casa-marola.json";

const Prato = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  nome: z.string().min(1),
  preco: z.number().positive(),
  serve: z.string(),
  descricao: z.string(),
  contem: z.array(z.string()),
});

/** Cores de fundo da marca, definidas em globals.css */
const Cor = z.enum(["espuma", "mar", "sol"]);

const Restaurante = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  nome: z.string().min(1),
  chamada: z.string(),
  /** true enquanto o cardápio for fictício: mostra o aviso de demonstração */
  demonstracao: z.boolean().default(false),
  /** Só dígitos, com DDI e DDD (ex.: 5511999998888). null = o cliente mostra o pedido ao garçom */
  whatsapp: z.string().regex(/^\d{12,13}$/).nullable(),
  mesas: z.number().int().positive(),
  /** Define quando vira o dia nas vendas da gestão */
  fuso: z.string().default("America/Sao_Paulo"),
  /** slug do prato que aparece na abertura do cardápio */
  pratoDaCapa: z.string(),
  categorias: z.array(z.object({ id: z.string(), nome: z.string(), cor: Cor, pratos: z.array(Prato).min(1) })).min(1),
});

const Medidas = z.record(
  z.string(),
  z.object({ larguraCm: z.number(), profundidadeCm: z.number(), alturaCm: z.number(), triangulos: z.number() }),
);

export type CorDaMarca = z.infer<typeof Cor>;
export type Medida = { larguraCm: number; profundidadeCm: number; alturaCm: number };
export type PratoDoCardapio = z.infer<typeof Prato> & { medida: Medida; esgotado: boolean };
export type RestauranteDoCardapio = Omit<z.infer<typeof Restaurante>, "categorias"> & {
  categorias: { id: string; nome: string; cor: CorDaMarca; pratos: PratoDoCardapio[] }[];
};

const medidas = Medidas.parse(medidasJson);

function montar(json: unknown): RestauranteDoCardapio {
  const restaurante = Restaurante.parse(json);
  return {
    ...restaurante,
    categorias: restaurante.categorias.map((categoria) => ({
      ...categoria,
      pratos: categoria.pratos.map((prato) => {
        const medida = medidas[prato.slug];
        if (!medida) throw new Error(`${prato.slug} está no cardápio mas não passou pelo pipeline 3D (npm run prato)`);
        return { ...prato, medida, esgotado: false };
      }),
    })),
  };
}

/** Cardápio dos arquivos, sem as mudanças do dono: para mostrar ao cliente, use `lerRestaurante`. Para incluir um restaurante, crie o JSON dele e adicione aqui. */
export const restaurantes = [montar(casaMarola)];

export const buscarRestaurante = (slug: string) => restaurantes.find((r) => r.slug === slug);

export const pratosDe = (restaurante: RestauranteDoCardapio) => restaurante.categorias.flatMap((c) => c.pratos);

/** Só o que dá para pedir agora */
export const precosDe = (restaurante: RestauranteDoCardapio) =>
  Object.fromEntries(pratosDe(restaurante).flatMap((p) => (p.esgotado ? [] : [[p.slug, p.preco]])));
