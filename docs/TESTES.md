# Verificação do Startup Valley

Verificações locais de 30/12/2026. Windows x64 com Node 26.13, npm 11.20, Chromium 161.0.8219.4 e WebKit do Playwright. MongoDB local 8.0.16 em réplica de um nó. O [histórico de CI](https://github.com/JaoVitorzds/startup-valley/actions) também registra verificações no Ubuntu 24.04.

## Evidências de execução

| Verificação | Resultado observado |
| --- | --- |
| Build, tipos e arte | Vite e TypeScript passaram. O verificador conferiu 97 sprites e 16.896 quadros de amostra para 108 opções. O Vite avisa sobre o tamanho do pacote principal e o Biome terminou sem erros, com 52 avisos e 57 sugestões. |
| Vitest | 4 de 4. Projeção inversa, pontos interativos, saída livre com rotação e economia. |
| Integração em réplica | Sessão, cadeira, chat acentuado, duas abas, entrega única, compra e edição concorrente. Site, mapa e expansão para 8 × 8. |
| Sociedade | Recusa e aceite de convite, duas agendas, aprovação concorrente de Nina, lançamento em dupla, cartaz único e dois reinícios do processo. Verificados saldo, equipe, reputação e decoração. |
| Visita e conta | Revogação, tentativa de gasto por visitante, expulsão, saída da sociedade, arquivamento, bloqueio, silêncio, novo login e exclusão de conta. |
| Rota solo | Seis agendas e nove feiras levaram à sede de 14 × 11. Saldo de 120 VC na empresa e 360 de reputação. |
| Jornada em navegador | Três contextos isolados. A execução gravada com temporizadores a 12× levou 129,45 s com as pausas para os cortes. A interrupção do processo provocou erros temporários de proxy esperados. A retomada terminou sem erros de página. |
| Persistência | Restauração em banco local novo, 12 coleções e respectivos índices verificados. Sessões excluídas da cópia. Segunda restauração no mesmo destino recusada. |
| [Criador](images/criador-1440.png) e [loja](images/boutique.png) | Criação de conta com dez campos, equipamento, débito de 60 VC e saldo de 240 VC. Novo login no WebKit após reiniciar o servidor. Teste de integração com perfil antigo, compra repetida e privacidade. |
| [Kitnet](images/ape-1440.png), [varanda](images/varanda.png) e [loft](images/loft.png) | A roda do mouse não alterou o cenário. As diferenças ficaram na região animada do personagem. A expansão de 6 × 6 para 8 × 8 e 11 × 10 usou um perfil com 2.300 VC e 300 XP preparados no banco isolado para testar os dois níveis. |
| Ubuntu e contêineres em 29/12 | [Execução de referência](https://github.com/JaoVitorzds/startup-valley/actions/runs/52639339347) com dois setups, build, integração, restauração, Docker Compose e prontidão após reiniciar o jogo. |
| Ambiente público em 29/12 | Dois clientes independentes em Chromium 1440 × 900 e WebKit 390 × 844, com HTTPS e WSS. A mensagem chegou no outro navegador. O primeiro ensaio clicou antes de fechar o painel. Após sincronizar o roteiro com o fechamento, a entrega deu 420 VC, a compra deixou 385 e a planta continuou em Decorar depois de recarregar. |

[Conversa](images/fluxo/04-conversa.png) · [Saída bloqueada](images/fluxo/ana-bloqueio.png) · [Posição aceita](images/fluxo/ana-posicao.png) · [Proposta](images/fluxo/16-proposta.png) · [Reconexão](images/fluxo/21-reconexao.png) · [Retomada](images/fluxo/21-retomada.png) · [Vitrine](images/fluxo/26-vitrine.png) · [Visita](images/fluxo/27-visita.png)

## Desempenho local

Uma página Chromium em segundo plano de automação, com 19 clientes independentes do SDK no mesmo salão. A contagem foi confirmada pelo fluxo de rede. Amostras de cinco segundos por resolução, com os demais avatares recebendo comandos de movimento. As caminhadas do teste usam passos acelerados. Não houve teste de carga no serviço público.

| Medida | Resultado |
| --- | --- |
| Página e recursos até a primeira carteira visível, Resource Timing | 2.278.550 bytes em loopback, sem contar frames WebSocket |
| 1440 × 900 | 60 fps, intervalo p95 de 16,8 ms |
| 390 × 844 na mesma máquina | 60 fps, intervalo p95 de 16,7 ms |
| 30 trocas pelo elevador, após congelar e reativar a aba | p95 de 80 ms do clique no destino à troca de controles |
| Heap JS após coleta, antes e depois das trocas | 8,02 → 8,75 MiB |
| Documentos, nós e listeners | 1 → 1, 158 → 208 e 235 → 243 |

Os intervalos vêm de requestAnimationFrame, a memória vem do protocolo de depuração do Chromium. A latência inclui o navegador e a automação. Não corresponde ao ping até a Virgínia. O crescimento observado inclui a primeira montagem dos painéis. A amostra é curta para descartar vazamentos de longo prazo. O pacote inicial reúne Phaser e a arte compartilhada. A separação por ambiente ainda pode reduzir o custo de entrada.

## Revisão visual

Capturas PNG reais em [1440 × 900](images/salao-1440.png), [1366 × 768](images/salao-1366.png), [390 × 844](images/salao-390.png), [360 × 800](images/salao-360.png) e [paisagem](images/paisagem.png). A [galeria](images/) mantém as quatro resoluções por cena e os painéis. O fluxo de usuários fictícios usa o catálogo v2, nomes de teste e identificadores aleatórios. O vídeo de portfólio foi montado com cortes diretos da execução de teste a 12×, com velocidade normal de caminhada. Os tempos de contrato do servidor público são os do catálogo.

O criador e a loja têm prévia com rotação e grade de opções. Nos interiores, o enquadramento acompanha o personagem em telas estreitas. A cama e o abajur permanecem na parede esquerda após as ampliações. O mural da oficina ocupa a parede ao lado da janela. As vistas laterais do personagem usam espelhamento.

## Repetição

Após a preparação local, com a réplica ligada, rode na raiz do projeto os comandos abaixo. As suítes criam bancos locais próprios com nomes aleatórios para integração, jornada e carga.

```sh
npm run check
npm run lint
npm test
node assets/src/check.ts
npm run integration
npm run verify:backup
npx playwright install chromium webkit
node --import tsx tests/journey.mjs
node tests/closet.mjs
node tests/load.mjs
```

- Para capturas, defina BASE com a origem local impressa pelo setup e rode `node tests/screens.mjs`. OUT controla o diretório. Este roteiro cria uma visita e um estúdio no ambiente escolhido.
- Para vídeo com cortes, configure SV_VIDEO=1 e SV_TEST_SPEED=12 e execute a jornada. Os arquivos ficam em `.local/journey`. Não publique gravações sem revisar os campos de conta.
- Para a verificação online, use `node tests/online.mjs` com BASE apontando para uma origem HTTPS autorizada. Essa verificação cria duas sessões de visitante e modifica os dados de uma delas. Não a execute em loop.

## Limites

Os testes móveis usam resolução e toque emulados. Faltam aparelhos físicos, teclado virtual nativo, redes móveis instáveis, macOS e uma sessão prolongada com vinte pessoas reais. O Docker Desktop do Windows não estava disponível. Não houve ensaio completo de todos os prazos de expiração, de cada combinação de móveis, de cada navegador ou de restauração do Atlas. A visita pública com duas sessões não substitui o teste de sociedade de três contextos, que foi executado localmente.
