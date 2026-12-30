# Arquitetura do Edifício Ipê

## Caminho de uma ação

1. O navegador recebe o cliente Vite pelo mesmo servidor da API e da sala Colyseus. Phaser 4 controla a cena em Canvas. React mantém controles, formulários e preferências. O protocolo TypeScript reside em [packages/shared/index.ts](../packages/shared/index.ts).
2. O cliente consulta `GET /api/me` e retoma uma sessão válida. `POST /api/guest` aceita o nome e a aparência inicial com credenciais opcionais. A criação com credenciais vincula a conta de imediato. `POST /api/login` abre uma sessão existente. As ações `link`, `logout` e `delete` usam a mesma origem. A senha é processada com bcrypt. A sessão revogável usa um cookie HttpOnly e Secure quando a origem usa HTTPS.
3. O cliente conecta com `joinOrCreate('valley')`. O processo agrupa jogadores por ambiente lógico. O servidor envia `state` individual, `frame` com atores da sala a 10 Hz, `chat`, `notice` e `reply`. O avatar visto em duas abas da mesma conta compartilha a presença.
4. Cada mensagem `act` carrega um identificador de requisição e a intenção. Para andar, a intenção indica o alvo ou a célula. O servidor calcula A* com quatro vizinhos, valida o ponto de uso e sinaliza a interação ao chegar. A cena interpola o movimento. Mudanças econômicas passam pela validação de autoridade e pela transação antes da atualização aos participantes.
5. Ao perder a conexão o cliente sinaliza a interrupção, encerra requisições pendentes e tenta ingressar de novo com espera progressiva e variação aleatória. O servidor revalida a sessão e o acesso, reconcilia prazos e envia os dados atuais. Andar até uma célula é transitório. O ambiente, os trabalhos e os bens ficam no banco.

## Consistência

O [servidor](../apps/server/) mantém um processo escritor e uma fila serial. Não execute duas réplicas do jogo sobre a mesma base. Escala horizontal exigiria coordenar presença, invalidação do cache e concorrência entre processos. Salas têm limite lógico de 20 pessoas. Quando necessário o servidor cria outra instância do salão.

| Coleção | Responsabilidade |
| --- | --- |
| users, credentials, sessions | Perfil, carteira, acesso e expiração de sessão |
| companies, places | Sócios, caixa, reputação, permissões, equipe e objetos |
| projects, invites, posters | Contratos, contribuições, aceite, visitas e vitrine |
| ledger, receipts | Créditos e débitos inteiros, origem, destinatário e repetição de operações |
| reports, sanctions, migrations | Moderação e versão do catálogo |

Uma instância de móvel fica na lista de seu espaço, com coordenadas nulas quando guardada. O item tem versão própria. Um índice exclusivo em `places.items.id` impede duplicação entre documentos. A empresa contém os IDs dos sócios com índice único parcial, o que impede uma pessoa de participar de duas empresas ativas. Propostas registram a versão da empresa. Projetos guardam os termos aceitos e as escolhas. O índice de liquidação por origem e destinatário e o de recibos por ator e chave complementam as transações da réplica.

## Economia de referência

O [catálogo](../packages/content/economia.json) define custos, dimensões, salários por trabalho e recompensas. O [briefing](../packages/content/jobs.ts) determina opções e respostas. O tempo é do servidor.

- A carteira começa com 300 VC. O cardápio leva a 420 e a compra da planta deixa 385. Site e mapa somam mais 235. Com 60 XP, ampliar por 450 deixa 170.
- Duas agendas sem funcionário rendem 220 ao caixa e 30 de reputação. Contratar Nina custa 200. O lançamento em dupla com Nina rende 240 + 60 − 20, termina com 300 no caixa e 65 de reputação e paga 160 VC e 35 XP a cada participante.
- Na rota individual, seis agendas financiam o estúdio de 600 VC. Nove feiras financiam a sede de 2.100. Sobram 120 no caixa com 360 de reputação.

## Criar outro prédio

Para um edifício independente, duplique a instalação, escolha outro banco, outra origem e outra chave de sessão. O cliente atual carrega uma planta de térreo por instalação. O salão de transbordo compartilha essa planta.

1. Abra [lobby.json](../packages/content/lobby.json) no Tiled com [ladrilho.png](../packages/content/ladrilho.png) na mesma pasta. Duplique antes de editar. A planta inicial usa 13 × 13 células de 64 × 32 pixels. Cada ponto lógico (x, y) aparece no JSON de objetos como (32x + 16, 32y + 16).
2. Preserve os nomes de interação da recepção, balcão, sofás, cartaz e elevador. Atualize em conjunto as camadas `furniture`, `interaction`, `blockers` e `spawn`. Deixe o ponto de uso livre e alcançável. O desenho de paredes, piso e luz é feito em código. As camadas visuais do editor servem de guia.
3. Exporte a nova planta para o caminho usado por [grid.ts](../packages/shared/grid.ts). O gerador `scripts/map.mjs` recria a planta original e sobrescreve esse arquivo. Se mudar as dimensões, ajuste também `lobby()` em [db.ts](../apps/server/db.ts), o enquadramento em [scene.ts](../apps/web/world/scene.ts) e a arte do térreo.
4. Ajuste os andares no catálogo antes de iniciar uma base nova. Em bases existentes, planeje a migração das salas já gravadas. Confira entradas, saída, colocação e interação em `npm test`, `npm run integration` e na jornada descrita em [Testes](TESTES.md).

## Guarda-roupa

O campo `me.owned` contém as peças adquiridas pelo jogador. A ação `outfit` recebe em `kind` uma chave do catálogo, como `accessory:5`. O servidor consulta o preço, rejeita compras repetidas e registra o débito e a posse na mesma transação. A ação `profile` só equipa opções iniciais ou adquiridas. Contas anteriores recebem os campos adicionais ao carregar o perfil.
