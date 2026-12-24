export class ErroDoServidor extends Error {
  constructor(
    mensagem: string,
    readonly status: number,
  ) {
    super(mensagem);
  }
}

const LIMITE_MS = 12_000;

/** fetch que devolve o JSON ou lança a mensagem já escrita para a pessoa ler. */
export async function chamar<T>(endereco: string, metodo = "GET", corpo?: unknown): Promise<T> {
  let resposta: Response;
  try {
    resposta = await fetch(endereco, {
      method: metodo,
      headers: corpo === undefined ? undefined : { "Content-Type": "application/json" },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
      cache: "no-store",
      signal: AbortSignal.timeout(LIMITE_MS),
    });
  } catch {
    throw new ErroDoServidor("Sem conexão. Confira a internet e tente de novo.", 0);
  }
  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok) throw new ErroDoServidor(dados?.erro ?? "Algo deu errado do nosso lado. Tente de novo.", resposta.status);
  return dados as T;
}
