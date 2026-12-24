# Cardápio em realidade aumentada

Cardápio digital em que o cliente aponta o celular para a mesa e vê o prato **no tamanho real** antes de pedir. Funciona no navegador, sem instalar aplicativo.

| Rota | O que faz |
| --- | --- |
| `/casa-marola?mesa=7` | Cardápio. As fotos ficam em escala entre si |
| `/casa-marola/<prato>` | Prato em 3D, comparação com talheres, lata ou cartão, e projeção na mesa |
| `/casa-marola/pedido` | Pedido e projeção de todos os pratos juntos na mesa |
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

## Publicar

Cada push na `main` ou no branch de desenvolvimento publica o site no GitHub Pages (`.github/workflows/publicar.yml`). Na primeira vez, ative em **Settings > Pages > Source: GitHub Actions**.

Em um servidor comum, use `npm run build` e `npm start`, com `ENDERECO_DO_SITE` apontando para o endereço público.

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
