# Publicação em uma única origem

A [instalação pública](https://startup-valley-nt3y.onrender.com/) usa um serviço web Node no Render, região da Virgínia, e MongoDB Atlas na AWS em us-east-1. O navegador abre HTTPS e WSS no mesmo domínio. O disco local do serviço pode ser descartado sem levar o progresso. Nenhum processo do computador de desenvolvimento é necessário.

## Configuração reproduzível

| Parâmetro | Valor |
| --- | --- |
| Repositório | [JaoVitorzds/startup-valley](https://github.com/JaoVitorzds/startup-valley), branch main |
| Serviço | Web Service, Node, plano Free, uma instância |
| Instalação e build | `npm ci --include=dev && npm run build` |
| Inicialização | `npm start` |
| Saúde | [processo](https://startup-valley-nt3y.onrender.com/health) e [prontidão com ping ao banco](https://startup-valley-nt3y.onrender.com/ready) |
| Integração | GitHub Actions dispara o deploy da revisão atual de main após os testes nativos e de contêiner. |

1. Crie um cluster Free e um usuário de aplicação restrito a leitura e escrita no banco do jogo, apenas nesse cluster. Permita no Atlas as faixas de saída publicadas para o serviço Render. São compartilhadas com outros serviços da região. Não abra o banco para toda a internet.
2. Configure a origem Git do serviço com a URL pública do repositório. Em Settings, copie o [Deploy Hook](https://render.com/docs/deploy-hooks) diretamente para o segredo RENDER_DEPLOY_HOOK de Actions no repositório. Essa URL privada permite iniciar um deploy. Se for exposta, regenere-a imediatamente e atualize o segredo. O [workflow](../.github/workflows/test.yml) passa o SHA testado, ignora revisões ultrapassadas e limita a publicação ao repositório original. Em um fork, atualize a condição do job somente depois de configurar seu próprio serviço. Se optar pela integração direta com um provedor Git, evite habilitar dois mecanismos de publicação. Mantenha a versão do Node compatível com o lockfile, testado em 26.13.0. Configure `NODE_ENV=production` e `MONGO_DB=valley`.
3. Guarde `MONGO_URI` e `SESSION_SECRET` somente nas variáveis privadas do serviço. Use a URI do driver Atlas com as credenciais do usuário de aplicação e um segredo de sessão aleatório e persistente de pelo menos 32 bytes. A rotação da chave invalida sessões, inclusive de visitantes. Nenhuma variável secreta deve começar com VITE_.
4. O Render fornece PORT e RENDER_EXTERNAL_URL. Para domínio próprio, defina ORIGIN com a origem HTTPS exata, sem caminho. A aplicação escuta em todas as interfaces no Render. Fora da plataforma use HOST e PORT explícitos. Não use as opções de tempo reduzido em produção.
5. Confirme a versão do commit, a resposta de prontidão, entrada de duas contas e troca de chat. Um novo deploy interrompe as conexões em andamento. A reconexão precisa de um cookie válido. Para reverter código, faça o deploy de um commit compatível com o banco atual. Reverter código não desfaz uma migração de dados.

## Capacidade e recuperação

- O [Render Free](https://render.com/docs/free) pode suspender o serviço após 15 minutos sem tráfego. O primeiro acesso precisa aguardar a retomada. As 750 horas gratuitas mensais são compartilhadas no espaço de trabalho. A disponibilidade e os limites de transferência e build dependem do plano. Não há monitor artificial para manter o serviço acordado.
- O [Atlas Free](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/) oferece 0,5 GB, até 100 operações por segundo e limites de tráfego de 10 GB em cada direção em sete dias. O cluster pode pausar após 30 dias sem conexão. A região e a oferta dependem do provedor.
- O banco gratuito não inclui cópias automáticas. A [rotina de restauração testada](OPERACAO.md) é local. Para uma instalação pública, planeje exportações privadas com as ferramentas oficiais do MongoDB, retenção e restauração em uma base separada antes de migrar. Nunca coloque essas cópias no GitHub.
- A versão atual carrega dados ativos em memória. A medição de 20 jogadores em loopback avalia o cliente e as regras. Ela não determina a capacidade da hospedagem compartilhada. Monitore memória, usuários inativos, histórico, tráfego e operações no banco antes de divulgar em grande escala.
