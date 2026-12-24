import { z } from "zod";
import { AREAS } from "@/lib/areas";
import { MINIMO_DA_SENHA } from "@/lib/limites";
import { abrirSessao, exigir, recusaDaSenha } from "@/servidor/acesso";
import { banco } from "@/servidor/banco";
import { gravarSenha } from "@/servidor/gestao";
import { lerCorpo, recusar, responder } from "@/servidor/resposta";
import { embaralhar } from "@/servidor/sessao";

const Troca = z.object({ nova: z.string().max(100), atual: z.string().max(100).optional() });

/** Trocar uma senha derruba todos os aparelhos que entraram com a antiga. */
export async function PUT(pedido: Request, { params }: RouteContext<"/api/[restaurante]/gestao/senhas/[area]">) {
  const { restaurante, area: nome } = await params;
  return exigir("gestao", restaurante, async () => {
    const area = AREAS.find((a) => a === nome);
    if (!area) return recusar("Senha desconhecida", 404);
    const troca = await lerCorpo(pedido, Troca);
    if (!troca || troca.nova.length < MINIMO_DA_SENHA[area]) return recusar(`Use pelo menos ${MINIMO_DA_SENHA[area]} caracteres`, 400);
    if (area === "gestao") {
      // Um celular esquecido aberto não basta para tomar a conta do dono.
      const recusa = await recusaDaSenha(pedido, area, restaurante, troca.atual ?? "");
      if (recusa) return recusa.status === 401 ? recusar("A senha atual não confere", 400) : recusa;
    }
    await gravarSenha(banco(), restaurante, area, embaralhar(troca.nova));
    if (area === "gestao") await abrirSessao(area, restaurante);
    return responder({ ok: true });
  });
}
