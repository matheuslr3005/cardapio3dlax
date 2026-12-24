import { z } from "zod";
import { buscarRestaurante } from "@/lib/cardapio";
import { banco } from "@/servidor/banco";
import { abrirSessao, encerrarSessao, segredo, senhaDaCozinha } from "@/servidor/cozinha";
import { lerCorpo, recusar, responder } from "@/servidor/resposta";
import { conferirSenha } from "@/servidor/sessao";

const Entrada = z.object({ senha: z.string().min(1).max(100) });

export async function POST(pedido: Request, { params }: RouteContext<"/api/[restaurante]/cozinha/entrar">) {
  const { restaurante } = await params;
  const senha = senhaDaCozinha(restaurante);
  if (!buscarRestaurante(restaurante) || !senha) return recusar("A cozinha deste restaurante ainda não foi configurada", 404);
  const entrada = await lerCorpo(pedido, Entrada);
  if (!entrada) return recusar("Digite a senha", 400);
  // Na Vercel este cabeçalho é escrito pela plataforma, não pelo visitante.
  const origem = pedido.headers.get("x-real-ip") ?? "sem-ip";
  const resultado = await conferirSenha(banco(), { restaurante, senha, tentativa: entrada.senha, origem, segredo: segredo() });
  if (resultado === "bloqueada") return recusar("Muitas tentativas. Espere 15 minutos.", 429);
  if (resultado === "errada") return recusar("Senha errada", 401);
  await abrirSessao(restaurante, senha);
  return responder({ ok: true });
}

export async function DELETE(_: Request, { params }: RouteContext<"/api/[restaurante]/cozinha/entrar">) {
  await encerrarSessao((await params).restaurante);
  return responder({ ok: true });
}
