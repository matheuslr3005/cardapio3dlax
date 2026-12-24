import { entrar, sair } from "@/servidor/acesso";

type Contexto = RouteContext<"/api/[restaurante]/gestao/entrar">;

export const POST = async (pedido: Request, { params }: Contexto) => entrar(pedido, "gestao", (await params).restaurante);

export const DELETE = async (_: Request, { params }: Contexto) => sair("gestao", (await params).restaurante);
