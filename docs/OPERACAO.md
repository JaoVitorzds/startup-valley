# Ambiente local e recuperação

## Iniciar o jogo

Abra um terminal na raiz e execute `.\setup.ps1` no PowerShell ou `sh setup.sh` no macOS ou Linux. Quem já usa Node.js 26 LTS e npm também pode usar `npm run setup`.

A instalação precisa de internet na primeira vez para obter dependências do npm e o executável do MongoDB. Em máquinas sem uma versão compatível do Node e npm, os lançadores tentam baixar a distribuição oficial do Node 26.13.0 em `.local/tools`, verificar SHA-256 e ajustar o PATH da execução. Não é preciso registrar o MongoDB como serviço do sistema. No Unix, o bootstrap precisa de curl, tar, awk e uma ferramenta de SHA-256. No Windows, o script usa o PowerShell. A disponibilidade dos binários depende da plataforma. O Tiled é opcional para editar o mapa.

O setup confere as dependências contra `package-lock.json`, usa `npm ci` quando necessário, compila o cliente e inicia a réplica rs0 de um único nó, a API e a sala WebSocket. O banco aplica os índices e a versão do catálogo automaticamente. Após os dois testes de prontidão, abra a URL impressa no console, normalmente `http://127.0.0.1:2567`. O navegador usa a mesma origem para API, WebSocket e arquivos.

| Operação | Comando |
| --- | --- |
| Diagnóstico de HTTP, primário, seed e migrações | `npm run doctor` |
| Encerrar o que o setup iniciou | `npm run stop` |
| Recompilar após alterar o código | `npm run stop` e depois `npm run setup` |
| Usar os lançadores com Node portátil | `.\setup.ps1 doctor`, `.\setup.ps1 stop`, `sh setup.sh doctor` ou `sh setup.sh stop` |
| Conferir tipos e regras | `npm run check` e `npm test` |
| Testar o servidor em banco descartável com réplica ativa | `npm run integration` |
| Adicionar os navegadores para os testes | `npx playwright install chromium webkit` |

O supervisor em segundo plano mantém a porta reservada. Executar a preparação novamente com o mesmo supervisor ativo apenas verifica a saúde. A preparação aguarda até quatro minutos pela inicialização dos serviços depois do build. O arquivo `.local/worker.log` reúne as mensagens do servidor. Em caso de falha, verifique primeiro `/health` para o processo e `/ready` para a conexão com o MongoDB. Não publique logs locais.

### Dados e conflitos de porta

A preparação cria `.env` somente se ele não existir. A chave de sessão é aleatória. No primeiro uso, o script procura portas desocupadas a partir de 2567 e 27179. Os dados persistem em `.local/data` com WiredTiger. O lançador exige MongoDB de desenvolvimento em loopback com rs0. O arquivo `.env.example` contém apenas o formato. Não o copie por cima da chave real.

Com um arquivo existente, a preparação preserva portas, banco e chave. Se uma porta configurada já estiver ocupada por outro processo, identifique o conflito antes de fazer alterações. Para mudar a porta do jogo, ajuste PORT e ORIGIN juntos com o servidor parado. A porta da réplica está gravada nos metadados do MongoDB e deve ser mantida no próximo uso. Não encerre serviços alheios nem use uma URI do Atlas para substituir o banco de testes.

Para trabalhar com recarga automática, mantenha o servidor local ligado e abra outro terminal com `npm run dev`. O Vite atende em `http://127.0.0.1:5173` e redireciona as chamadas ao servidor. Se o setup selecionou outra porta, defina PORT com esse valor no terminal do Vite antes de iniciar. Para executar manualmente, pare o supervisor e abra terminais separados para `npm run db` e `npm start`, nessa ordem. Aguardando o primário, o primeiro comando anuncia a porta. Use Ctrl+C para encerrar processos iniciados manualmente.

## Cópia de segurança local

Com o ambiente do setup ligado, rode `npm run backup`. O programa lê em uma transação de snapshot e grava um arquivo Extended JSON comprimido em `.local/backups`. O arquivo inclui dados de contas vinculadas, hashes, denúncias, empresas, itens, histórico e índices. Trate-o como confidencial. A compressão não oferece sigilo. Guarde cópias externas apenas em armazenamento privado e criptografado.

Para restaurar em **outro banco**, substitua o nome de exemplo pelo arquivo efetivamente criado.

```sh
npm run restore -- 2026-12-29T17-23-46-701Z.ejson.gz sv_restored_revisao
```

O destino precisa ter prefixo `sv_restored_` e estar vazio. O importador cria as coleções e os índices e grava os documentos em uma transação. O servidor em execução continua usando a base original. Para passar à nova base, execute `npm run stop`, guarde o valor anterior de MONGO_DB, altere somente MONGO_DB em `.env` e execute o setup. A reversão usa o mesmo procedimento com o valor anterior. Não exclua o original durante a conferência.

- Sessões não entram na exportação para evitar a reativação de sessões revogadas. Após uma restauração, entre novamente com login e senha. Visitantes sem conta vinculada não recuperam a sessão por esse método. Reinícios normais usam o mesmo banco e preservam as sessões válidas.
- Esta ferramenta foi projetada para bases pequenas da réplica local. Lê os documentos em memória e limita a restauração a 128 MiB descomprimidos. Não é uma política de backup automático do Atlas e não opera no banco isolado do Compose.
- `npm run verify:backup` cria duas bases locais temporárias com nomes aleatórios. Compara os dados e os índices das 12 coleções, verifica a exclusão de sessões, tenta restaurar novamente no mesmo destino e reabre o banco com o código do servidor. O teste remove as bases e o arquivo criados pela própria execução.

## Moderação local

O acesso ao terminal e ao banco de desenvolvimento é restrito ao operador. Não há endpoint público de administração. Use `node scripts/moderate.mjs list` para ler privadamente até 50 denúncias não expiradas. Não compartilhe identificadores ou texto de denúncias em issues públicas.

Para uma suspensão ou reativação, pare o jogo e inicie apenas `npm run db`. Após revisar a denúncia, em outro terminal rode `node scripts/moderate.mjs suspend ID --confirm` ou `node scripts/moderate.mjs resume ID --confirm` com o identificador correto. A ferramenta altera a revisão da conta, registra a ação e invalida sessões em uma transação. O histórico da medida expira em 30 dias. A suspensão permanece até reativação explícita. Interrompa o banco manual e reinicie com o setup. Em contas visitantes, a revogação elimina o único meio de entrada. A CLI foi limitada intencionalmente ao banco local e não administra contas públicas.

## Docker Compose

Use `docker compose up --build` com o Docker Engine ativo. O Compose publica o jogo apenas em `127.0.0.1:2567`. Pode-se definir SV_HTTP_PORT para usar outra porta externa. MongoDB 8.0.16 fica em uma rede interna sem porta publicada. Um contêiner inicializa a réplica ou aguarda a existente e termina após a eleição. O processo do jogo roda como usuário node. A chave fica no volume session-key e o banco em mongo-data. O comando `docker compose down` preserva ambos. Não acrescente a opção de exclusão de volumes se deseja manter os dados.

O Compose e o setup nativo possuem bases independentes. Para CI local, `docker compose config --quiet` verifica o arquivo. O fluxo em `.github/workflows/test.yml` configura uma réplica nativa no runner e executa as verificações de aplicação e restauração, sem credenciais externas.

## Verificações executadas em 29/12/2026

- Windows x64, Node 26.13.0 e npm 11.20.0. Em cópia de trabalho separada, instalação por npm ci, build do Vite, HTTP 6529, rs0 em 27299. Setup executado novamente, parada e reinício. Diagnóstico bem-sucedido, com um salão inicial e uma migração.
- Nova cópia sem `.env` com as portas padrão ocupadas. Duas execuções via PowerShell mantiveram a mesma chave e o mesmo processo, em HTTP 2568 e MongoDB 27180. Primário e endpoints confirmados. Supervisores desses testes encerrados.
- Antes de finalizar, foi corrigida a exportação de opções ausentes de índices. A versão corrigida passou por backup, restauração em base inédita e duas execuções de verificação com itens, saldos, projetos e sociedade sintéticos. Suspensão, revogação e reativação foram verificadas em uma conta de teste.
- O script Unix passou pela análise sintática e pelo diagnóstico em Git Bash no Windows. Em Ubuntu 24.04 no GitHub Actions passaram duas chamadas do setup, os testes, o backup e a restauração. Em outro runner, Docker Compose construiu a imagem, iniciou o banco e o jogo e confirmou a prontidão antes e depois de reiniciar o serviço. O Docker Desktop não respondeu no Windows. O macOS e o download em máquina sem Node não foram testados.
