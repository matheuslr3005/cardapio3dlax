import { exigir } from "@/servidor/acesso";
import { banco } from "@/servidor/banco";
import { lerPainel } from "@/servidor/pedidos";
import { responder } from "@/servidor/resposta";

export async function GET(_: Request, { params }: RouteContext<"/api/[restaurante]/cozinha">) {
  const { restaurante } = await params;
  return exigir("cozinha", restaurante, async () => responder(await lerPainel(banco(), restaurante)));
}
