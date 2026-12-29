# Convivência e dados

Use um apelido. Não publique telefone, endereço, senha ou contatos de terceiros. Assédio, ameaças, discriminação, spam, fraude e invasão de privacidade são incompatíveis com este espaço. Os créditos do jogo não têm valor financeiro.

Mensagens e acenos são da sala atual. Abra Falar e Pessoas na sala para acessar o perfil de outro jogador. Você pode silenciar, bloquear ou denunciar. A denúncia deve descrever o ocorrido sem expor dados particulares. Não há mensagens diretas ou garantia de moderação em tempo real. Quem controla um espaço pode encerrar visitas e rever convites.

## O que fica registrado

- O navegador guarda preferências de interface e um cookie de sessão de até 30 dias. Uma conta vinculada usa login e hash de senha. Não há recuperação por e-mail. Não reutilize sua senha de outro serviço.
- O MongoDB guarda perfil, sala, saldo, experiência, inventário, empresas, contratos, lançamentos e decisões. A posição instantânea muda em memória. O chat normal circula pela conexão de jogo e fica no histórico local da sala. O servidor não mantém uma coleção de conversas.
- Denúncias incluem autor, alvo, sala, motivo e data. A expiração configurada é de 30 dias. Recibos de operação expiram em sete dias. A remoção por índice TTL é assíncrona. Isso não define a retenção independente de logs técnicos dos provedores.
- Apartamentos e estúdios começam privados. Ao abrir uma sala ou publicar um projeto, o nome escolhido e informações do espaço podem ficar visíveis a outros jogadores.
- Em Opções, contas vinculadas podem escolher Excluir conta. Isso remove credenciais, sessões, perfil, apartamento e recibos pessoais. A empresa pode continuar com outro sócio. Lançamentos, registros de projetos e denúncias podem permanecer com identificadores internos. Sair apenas encerra a sessão.

A instalação pública usa Render e MongoDB Atlas nos EUA. A ferramenta de moderação descrita em [Operação](OPERACAO.md) atende a instalações locais. O serviço público não possui painel de administração ou suporte permanente.
