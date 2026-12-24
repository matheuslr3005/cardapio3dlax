import { banco } from "@/servidor/banco";
import { lerPainel } from "@/servidor/pedidos";
import { naCozinha, responder } from "@/servidor/resposta";

export async function GET(_: Request, { params }: RouteContext<"/api/[restaurante]/cozinha">) {
  return naCozinha((await params).restaurante, async ({ slug }) => responder(await lerPainel(banco(), slug)));
}
