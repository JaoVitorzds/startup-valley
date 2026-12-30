# Guia de arte

O conjunto de sprites do edifício foi desenhado para o jogo em TypeScript. As rotinas usam coordenadas inteiras, contornos ameixa, madeira mel, verdes e tecidos em coral. Os conceitos originais orientaram cores, materiais e proporções. Todas as formas são reproduzíveis a partir do código. O compilador dispensa o kit privado e qualquer serviço de geração.

## Recriar os arquivos

Na raiz, use Node 24 ou 26 e as dependências do lockfile. Execute a conferência antes de gerar a arte para detectar imagens desatualizadas no repositório.

```sh
npm ci
node assets/src/check.ts
npm run art
node assets/src/check.ts
```

Para revisar as pranchas ampliadas sobre um fundo damasco, rode os dois comandos abaixo. A pasta de revisão está fora do Git.

```sh
npm run art -- .local/pranchas
node assets/src/inspect.ts .local/pranchas
```

O arquivo `assets/src/compile.ts` usa Sharp para gravar os PNGs transparentes de `assets/dist/art`. O atlas usa um nome derivado do conteúdo. Seu manifesto, `assets/src/frames.json`, registra dimensões, coordenadas, pivôs e o SHA-256 dos retângulos e pixels RGBA. A margem de dois pixels inclui um pixel de extrusão nas quatro bordas e um de respiro transparente. Ao alterar os desenhos, versione o manifesto junto com os PNGs.

O navegador inicia o carregamento quando importa `assets/src/atlas.ts`. A promessa `atlasReady` indica se a imagem foi carregada com as dimensões esperadas. O acesso síncrono `getSprite('sofa-0')` devolve uma superfície de desenho compartilhada, mantida em cache. Antes da carga ou para uma chave inexistente, o retorno é `undefined`. A cena deve tratar cada superfície como somente leitura. Ícones e miniaturas também têm arquivos individuais para uso em HTML.

## Personagens

Cada aparência combina pele, corte e cor do cabelo, olhos, óculos, blusa, calça, tênis, chapéu e acessórios. O catálogo em `packages/content/wardrobe.ts` separa 83 opções iniciais e 25 da loja. O arquivo `avatar.ts` gera uma prancha de 1.152 × 320 pixels para a combinação escolhida e um retrato de 32 × 32 para a interface. As células medem 48 × 80, com pivô em (24, 72). As linhas seguem sudeste, sudoeste, noroeste e nordeste. Os perfis opostos reutilizam o desenho espelhado do mesmo lado do corpo. As poses de costas têm desenho próprio.

| Colunas, começando por zero | Ação |
| --- | --- |
| 0–3 | Repouso e piscada |
| 4–9 | Caminhada |
| 10–11 | Sentar |
| 12–15 | Digitar |
| 16–19 | Acenar |
| 20–23 | Comemorar |

## Móveis e decoração

A grade isométrica usa ladrilhos de 64 × 32. Em `iso.ts`, um avanço de 32 unidades representa uma célula em cada eixo do piso. A largura de quadro é `32 × (largura + profundidade)`. Para os 16 móveis, a âncora central do piso fica em `(w/2, h − 8 − 8 × (largura + profundidade))`, com `w` e `h` em pixels. A projeção do centro da peça deve coincidir com essa âncora. A cena desenha a sombra de contato separadamente.

As rotações 0, 1, 2 e 3 apontam a frente da peça para sudoeste, noroeste, nordeste e sudeste. As peças de tamanho retangular trocam de largura e profundidade nas rotações ímpares. Para encaixar alguém à mesa, desenhe `posto-N-fundo`, o personagem e `posto-N-frente`, nessa ordem. Ambas as camadas compartilham o mesmo pivô.

| Fonte em `assets/src` | Conteúdo |
| --- | --- |
| `pixels.ts`, `iso.ts` | Paleta, desenho em grade e projeção de volumes |
| `furniture.ts`, `foliage.ts` | Registro do catálogo, sofás, poltronas, mesas, banquetas e plantas |
| `studio.ts`, `tabletop.ts` | Posto, cama, luminária, tapete, livros e canecas |
| `collection.ts` | Estante, carrinho de café, vaso, fliperama, almofada com gato e mural |
| `accents.ts`, `walls.ts` | Luminárias, samambaia, cafeteira, rack, quadro de avisos, prateleira e cartaz |
| `icons.ts`, `effects.ts` | Onze ícones de 24 × 24 e faixas de vapor, brilho e folhas |

Para criar uma peça, cadastre seu ID e ocupação em `packages/content/economia.json`, adicione o desenho à lista de `furniture.ts`, gere os arquivos e confira as quatro vistas. Teste sobreposição, uso e passagem também dentro do jogo.

## Verificações

O verificador de arte compara os 97 desenhos com os PNGs, os pixels e bordas do atlas e os pivôs do manifesto. Também confere quatro vistas distintas por móvel e a recomposição das duas camadas do posto. Para 176 aparências de amostra, confere 16.896 quadros, verificando limites do corpo, altura em repouso, pivô dos pés e poses repetidas por direção.

Na revisão local de 29/12/2026, duas compilações produziram o mesmo identificador de atlas. A imagem de 1.024 × 932 ocupou 74.588 bytes. Em Chromium e WebKit do Playwright, os 97 recortes tinham pixels visíveis, dimensões corretas e identidade preservada no cache. O teste usou navegadores automatizados no Windows. Ele cobre o carregamento e a geometria das imagens. A avaliação de animação, oclusão e interação depende das capturas e jornadas do jogo.