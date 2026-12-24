import { describe, expect, it } from "vitest";
import { interpretarEnviados } from "@/lib/enviados";
import { interpretar, linkDoWhatsapp, mensagemDoPedido, totalDe, VAZIO } from "@/lib/pedido";

describe("pedido", () => {
  const linhas = [
    { nome: "Burger da casa", preco: 46, quantidade: 2 },
    { nome: "Pão & manteiga", preco: 12.5, quantidade: 1 },
  ];

  it("soma preço vezes quantidade", () => expect(totalDe(linhas)).toBe(104.5));

  it("a mensagem chega inteira pelo link do WhatsApp", () => {
    const mensagem = mensagemDoPedido({ mesa: "7", linhas, observacao: " sem cebola ", total: "R$ 104,50" });
    expect(mensagem).toBe("Pedido da mesa 7\n\n2x Burger da casa\n1x Pão & manteiga\n\nObservação: sem cebola\n\nTotal: R$ 104,50");
    expect(new URL(linkDoWhatsapp("5511999998888", mensagem)).searchParams.get("text")).toBe(mensagem);
  });

  it("ignora armazenamento corrompido ou adulterado", () => {
    expect(interpretar("{nem json")).toEqual(VAZIO);
    expect(interpretar("null")).toEqual(VAZIO);
    expect(interpretar(JSON.stringify({ quantidades: { a: -1, b: "3", c: 1.5, d: 999, e: 2 }, mesa: 5 }))).toEqual({
      quantidades: { d: 20, e: 2 },
      observacao: "",
      mesa: null,
    });
  });
});

describe("pedidos já enviados por este celular", () => {
  const agora = 100 * 3_600_000;

  it("esquece os antigos e ignora armazenamento adulterado", () => {
    const recente = { id: "a", em: agora - 3_600_000 };
    expect(interpretarEnviados(JSON.stringify([recente, { id: "b", em: 0 }, { id: 3, em: agora }, null]), agora)).toEqual([recente]);
    expect(interpretarEnviados("{nem json", agora)).toEqual([]);
    expect(interpretarEnviados('{"a":1}', agora)).toEqual([]);
    expect(interpretarEnviados(null, agora)).toEqual([]);
  });
});
