import { entrar, sair } from "@/servidor/acesso";

type Contexto = RouteContext<"/api/[restaurante]/cozinha/entrar">;

export const POST = async (pedido: Request, { params }: Contexto) => entrar(pedido, "cozinha", (await params).restaurante);

export const DELETE = async (_: Request, { params }: Contexto) => sair("cozinha", (await params).restaurante);
