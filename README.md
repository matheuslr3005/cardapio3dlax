# Cardápio em realidade aumentada

Cardápio digital em que o cliente aponta o celular para a mesa e vê o prato **no tamanho real** antes de pedir. Funciona no navegador, sem instalar aplicativo.

| Rota | O que faz |
| --- | --- |
| `/casa-marola?mesa=7` | Cardápio. As fotos ficam em escala entre si |
| `/casa-marola/<prato>` | Prato em 3D, comparação com talheres, lata ou cartão, e projeção na mesa |
| `/casa-marola/pedido` | Envio do pedido para a cozinha, acompanhamento e projeção de todos os pratos juntos na mesa |
| `/casa-marola/cozinha` | Tela da cozinha, com senha: libera mesas e leva cada pedido de novo a entregue |
| `/casa-marola/gestao` | Área do dono, com senha própria: vendas do dia, preços, pratos esgotados, mesas e senhas |
| `/casa-marola/qr` | Cartões com QR code de cada mesa, prontos para imprimir |
| `/casa-marola/creditos` | Autores dos modelos 3D de demonstração (exigência da licença CC BY) |

## Rodar

```bash
npm install
npm run dev
```

A realidade aumentada só abre em **https** e em um **celular**: iPhone pelo Safari (AR Quick Look), Android pelo Chrome (WebXR ou Scene Viewer). No computador, a página do prato mostra um QR code para continuar no celular.

## Identidade visual

- **Cores** (`src/app/globals.css`): espuma, mar, sol e brasa. Cada categoria do cardápio escolhe seu fundo com `cor` no JSON do restaurante.
- **Logo** (`src/marca/logo.tsx`): gerado em vetor por `marca/gerar-logo.py`. Os SVG prontos para usar em cartaz, avental ou rede social estão em `public/marca/`.
- **Letra**: Shrikhand nos títulos, Schibsted Grotesk no resto. As duas são livres para uso comercial (licença OFL).
- **Imagem do link** no WhatsApp: `marca/compartilhar.html`.

O cliente não vê medidas em centímetros. Elas continuam em `src/data/medidas.json` porque é delas que saem a escala das fotos e a do AR.

## Pedidos e cozinha

1. O cliente envia o pedido. Nome e preço vêm do cardápio no servidor, nunca do celular.
2. O primeiro pedido de uma mesa espera alguém tocar em **Liberar mesa**. Depois, os pedidos dela vão direto para a cozinha por 5 horas (cada pedido renova o prazo) ou até alguém fechar a mesa.
3. A cozinha avança: novo, preparando, pronto, entregue. O cliente acompanha no celular.

A cozinha e a gestão podem ser instaladas como aplicativo (Chrome, Edge ou Safari) e têm ícone próprio. A cozinha fica conectada por um ano; a gestão, por 30 dias. Trocar a senha derruba todos os aparelhos.

O que o dono muda fica no banco, por cima do JSON do restaurante (`src/servidor/gestao.ts`): depois de um ajuste no painel, editar o mesmo campo no JSON não tem efeito. As páginas do cardápio são estáticas e se refazem a cada mudança.

O pedido leva o total que o cliente viu. Se um preço mudou ou um prato esgotou nesse meio-tempo, ele confere antes de enviar de novo.

No plano gratuito, o Neon dá cerca de 400 horas de banco ligado por mês, e a tela da cozinha aberta mantém o banco ligado. Passou disso, os pedidos param até o mês virar: restaurante de verdade precisa do plano pago.

As telas consultam o servidor a cada poucos segundos. Regras em `src/servidor/pedidos.ts`, tabelas em `banco/esquema.sql`.

| Variável | Para quê |
| --- | --- |
| `DATABASE_URL` | Postgres (Neon, criado pela Vercel) |
| `SENHA_CASA_MAROLA` | Senha inicial da cozinha. Cada restaurante tem a sua: `SENHA_` + slug em maiúsculas. Vale até ser trocada na gestão |
| `SENHA_GESTAO_CASA_MAROLA` | Senha inicial do dono: `SENHA_GESTAO_` + slug |
| `SEGREDO_DA_SESSAO` | Assina a sessão da cozinha. Trocar derruba todas as telas abertas |

Para rodar no computador, traga as variáveis e crie as tabelas:

```bash
vercel env pull .env.local
```

```bash
npm run banco
```

O banco é o mesmo em produção e desenvolvimento, e o `npm run build` também lê dele: pedidos de teste aparecem na cozinha de verdade. Para testar à vontade, aponte `DATABASE_URL` para outro banco.

## Publicar

A Vercel publica a cada push. O GitHub Actions roda os testes e mantém no GitHub Pages só um redirecionamento do endereço antigo (`redirecionar/`).

## Colocar um prato novo

1. **Escaneie** o prato com um aplicativo de fotogrametria (Polycam, RealityScan, Scaniverse) e exporte em GLB, OBJ ou USDZ. *Gaussian splats* não servem: o AR do iPhone e do Android só aceita malha.
2. **Meça com uma régua** a maior largura do prato servido. É a única medida necessária.
3. Salve o arquivo em `pipeline/entrada/` e registre em `pipeline/pratos.json`:

   ```json
   "moqueca": { "entrada": "moqueca.glb", "larguraCm": 28 }
   ```

4. Com o ambiente Python ativado, gere e confira os arquivos:

   ```bash
   npm run prato -- moqueca
   ```

   ```bash
   npm run conferir
   ```

5. Inclua o prato, com o mesmo slug, em `src/data/restaurantes/<restaurante>.json`.

Ajustes opcionais em `pratos.json`: `girarGraus`, `recorte` (círculo do prato, para tirar restos da mesa), `ilhaMinima` (fração mínima da malha para manter um pedaço solto), `basePercentil` e `rugosidade`.

### Ambiente do pipeline (uma vez só, Python 3.13)

```bash
python3.13 -m venv .venv && . .venv/bin/activate && pip install -r pipeline/requirements.txt
```

## Colocar um restaurante novo

Copie `src/data/restaurantes/casa-marola.json`, ajuste e registre o arquivo em `src/lib/cardapio.ts`. Com `whatsapp` preenchido (só números, com 55 e DDD), o pedido sai pelo WhatsApp; com `null`, o cliente mostra a tela ao garçom. As cores ficam em `src/app/globals.css`.

## Garantia de tamanho

O tamanho é a promessa do produto, então é conferido em três pontos: o pipeline aplica a escala na malha, `npm run conferir` reabre GLB e USDZ e falha se houver diferença acima de 1 mm, e `npm test` compara os arquivos publicados com o que o cardápio anuncia. O redimensionamento por pinça fica travado no AR.
