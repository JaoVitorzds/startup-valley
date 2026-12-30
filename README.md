# Startup Valley

[**Jogar no navegador**](https://startup-valley-nt3y.onrender.com/) · [Vídeo do jogo](docs/Startup-Valley.mp4) · [Galeria](docs/images/) · [Testes e medições](docs/TESTES.md) · [Como hospedar](docs/DEPLOY.md)

O café do Edifício Ipê está com o cardápio desatualizado. A barista precisa de ajuda e você acabou de se mudar para o primeiro andar. Pegue o serviço, suba até o computador do seu apê e decida o que fazer com os primeiros 120 VC.

![Kitnet no primeiro andar, com vista para a cidade](docs/images/ape-1440.png)

**Startup Valley** é um jogo multiplayer isométrico em português. Você pode fazer trabalhos por conta própria, montar um estúdio com outra pessoa e lançar um aplicativo que aparece no térreo para os vizinhos. Os créditos VC são fictícios.

> A hospedagem gratuita entra em repouso depois de um período sem atividade. A primeira abertura pode levar cerca de um minuto. Para jogar com alguém no mesmo aparelho, use navegadores ou perfis separados. Duas abas comuns compartilham a mesma sessão.

## Antes da mudança

Na primeira visita, escolha **Entrar** para criar o personagem. Experimente as 83 opções iniciais em dez categorias e gire o personagem para ver os detalhes. Você pode criar uma conta ali mesmo ou jogar como visitante. Se já tem uma conta, escolha **Já tenho conta**.

| Criador de personagem | Loja do guarda-roupa |
| --- | --- |
| ![Prévia do cabelo e do traje](docs/images/criador-1440.png) | ![Provador da loja](docs/images/boutique.png) |

Abra o retrato no canto superior esquerdo para mudar a aparência. A loja tem mais 25 opções por VC. Confira o preço, confirme a compra e use **Salvar avatar** para vestir a peça.

## Do café à sede

| Seu canto no primeiro andar | Um projeto a quatro mãos |
| --- | --- |
| ![Planta posicionada na kitnet](docs/images/fluxo/ana-movido.png) | ![Duas pessoas e Nina na oficina](docs/images/fluxo/21-projeto-em-dupla.png) |
| Compre, gire e mova as peças. Uma passagem livre até a porta é obrigatória. | Escolham o trabalho, distribuam as tarefas e confirmem a publicação juntos. |

- **Proteja seu progresso.** Se entrou como visitante, em Opções, vincule uma conta para recuperar o progresso em outro navegador. Limpar cookies ou sair sem vincular pode fazer você perder o acesso.
- **Explore o prédio.** Clique ou toque no chão para andar. Selecione um sofá para sentar ou a barista para conversar. Nos interiores, a câmera acompanha o personagem em telas estreitas. Arraste para olhar em volta. A roda do mouse e a pinça não alteram o tamanho do apartamento.
- **Converse.** Use Falar ou Enter para abrir o chat da sala. Esc fecha o painel ou cancela a edição. Vizinhança reúne as ações sociais. Respeite os demais jogadores e evite compartilhar dados pessoais.
- **Monte sua casa.** Use o elevador, entre no apartamento e procure o computador. Em Decorar, abra a loja ou escolha um objeto do piso. Toque numa célula ou use as setas durante o posicionamento.
- **Abra sua empresa.** No elevador, escolha Abrir estúdio. Há três espaços de trabalho, três profissionais para contratar e seis tipos de serviço. A empresa tem caixa e reputação próprios. Tanto a evolução solo quanto a sociedade permitem chegar à sede.

<p align="center">
  <img src="docs/images/torre-390.png" width="29%" alt="Entrada com a torre ao pôr do sol">
  <img src="docs/images/fluxo/beto-cafe.png" width="29%" alt="Serviço do café no celular">
  <img src="docs/images/fluxo/16-proposta.png" width="29%" alt="Aprovação de uma contratação">
</p>

## Rodar no seu computador

Baixe o código e, na raiz, execute um dos lançadores. Na primeira vez, eles precisam de internet para obter as dependências e o MongoDB local.

| Ambiente | Comando |
| --- | --- |
| Windows com PowerShell | `.\setup.ps1` |
| Linux ou macOS | `sh setup.sh` |
| Node 26 e npm instalados | `npm run setup` |
| Docker com Compose | `docker compose up --build` |

Abra a URL impressa, normalmente [127.0.0.1:2567](http://127.0.0.1:2567). O setup nativo mantém o banco em `.local/data`. Rode `npm run doctor` para conferir a réplica, `npm run dev` para trabalhar com recarga automática e `npm run stop` para encerrar o supervisor. No Compose use `docker compose down`. Os dois modos mantêm volumes de dados independentes.

## Por dentro do jogo

| Pasta | Responsabilidade |
| --- | --- |
| [apps/web](apps/web) | Phaser 4, mundo em Canvas, interface React, áudio e cliente Colyseus |
| [apps/server](apps/server) | Node.js, sessões, salas, transações e persistência MongoDB |
| [packages/shared](packages/shared) | Tipos TypeScript, projeção, rotas e validação de espaço |
| [packages/content](packages/content) | Mapa Tiled, contratos, preços e progressão |
| [assets/src](assets/src) | Desenhos em código, animações e compilador do atlas |
| [tests](tests) | Vitest, integração com réplica e jornadas Playwright |

Para contribuir, preserve a autoridade do servidor sobre preços, tempo, posse e pagamentos. Inclua um teste para mudanças de regra e uma captura de computador e celular para mudanças visuais. Nunca inclua segredos, cópias do banco ou dados reais de jogadores em um pull request.

[Arquitetura e novo prédio](docs/CONTRATO.md) · [Direção de arte](docs/ARTE.md) · [Operação e backup](docs/OPERACAO.md) · [Comunidade e dados](docs/COMUNIDADE.md) · [Progresso](docs/PROGRESSO.md)

## Créditos e licenças

Código sob [MIT](LICENSE). Arte original e capturas sob [CC BY 4.0](docs/licencas/ARTE.md). As fontes Nunito e Pixelify Sans são distribuídas sob a SIL Open Font License. Veja os [créditos e licenças de terceiros](docs/licencas/ARTE.md).