/** Uma resposta representa a decisão completa. A autoridade confirma a combinação no aceite. */
type Brief = { hint: string; example: string; options: string[] };
type Puzzle = [string, string, string, string, string];
const menu: Brief = {
  hint: 'Troquei os preços e o cardápio ficou uma bagunça. Me ajuda?',
  example: 'Escolha entre preços bem legíveis e fotos que dão água na boca.',
  options: ['Texto maior', 'Fotos maiores'],
};
const puzzles: Record<string, Puzzle[]> = {
  site: [
    [
      'Monte a vitrine das duas plantas de sombra.',
      'A samambaia gosta de sombra, assim como a jiboia. O girassol precisa de sol.',
      'Samambaia + jiboia',
      'Girassol + jiboia',
      'Samambaia + girassol',
    ],
    [
      'Escolha duas flores para um buquê amarelo.',
      'O girassol e a acácia estão amarelos. A rosa é vermelha.',
      'Girassol + acácia',
      'Rosa + girassol',
      'Acácia + rosa',
    ],
    [
      'Crie uma coleção para espaços secos.',
      'Cacto e agave suportam a seca. A avenca pede umidade.',
      'Agave + cacto',
      'Cacto + avenca',
      'Avenca + agave',
    ],
  ],
  mapa: [
    [
      'Trace um roteiro de sábado.',
      'Saia do metrô, passe na feira e termine no parque.',
      'Metrô → feira → parque',
      'Feira → metrô → parque',
      'Parque → feira → metrô',
    ],
    [
      'Ligando os pontos culturais.',
      'O cinema abre por último. O sebo vem logo após o museu.',
      'Museu → sebo → cinema',
      'Sebo → museu → cinema',
      'Museu → cinema → sebo',
    ],
    [
      'Organize o passeio pela avenida.',
      'A ponte fica entre o café e a praça. Comece na praça.',
      'Praça → ponte → café',
      'Praça → café → ponte',
      'Café → ponte → praça',
    ],
  ],
  agenda: [
    [
      'Reserve dois cortes de 30 minutos.',
      'A barbearia abre às 9h. Às 10h já há outro cliente.',
      '9h e 9h30',
      '9h e 9h15',
      '9h30 e 10h',
    ],
    [
      'Encaixe duas barbas de 20 minutos.',
      'A cadeira só está livre das 14h às 14h40.',
      '14h e 14h20',
      '14h e 14h10',
      '14h e 14h30',
    ],
    [
      'Agende barba de 15 min e corte de 45 min, nessa ordem.',
      'Somente uma cadeira livre entre 16h e 17h.',
      '16h e 16h15',
      '16h e 16h30',
      '16h e 16h10',
    ],
  ],
  dupla: [
    [
      'Desenhe a fila digital do café.',
      'O cliente confirma o pedido antes de receber a senha.',
      'Pedido → confirmar → senha',
      'Senha → pedir → confirmar',
      'Pedido → senha → confirmar',
    ],
    [
      'Desenhe o pedido para retirada.',
      'É preciso escolher o horário antes de emitir a senha.',
      'Escolha → horário → senha',
      'Escolha → senha → horário',
      'Senha → horário → escolha',
    ],
    [
      'Desenhe o fluxo de cancelamento.',
      'Depois de confirmar o cancelamento, devolva a vaga à fila.',
      'Pedido → confirmar → liberar',
      'Pedido → liberar → confirmar',
      'Liberar → pedido → confirmar',
    ],
  ],
  teste: [
    [
      'Teste a fila com um pedido sem confirmação.',
      'Não emita senhas para pedidos incompletos.',
      'Pedir confirmação',
      'Emitir duas senhas',
      'Chamar a próxima pessoa',
    ],
    [
      'Teste uma retirada com horário esgotado.',
      'Cada faixa tem limite. Não perca o pedido.',
      'Oferecer outro horário',
      'Ignorar o limite',
      'Apagar o pedido',
    ],
    [
      'Teste um cancelamento ainda não confirmado.',
      'Preserve a reserva até a confirmação.',
      'Manter a vaga',
      'Liberar a vaga',
      'Cancelar a fila inteira',
    ],
  ],
  feira: [
    [
      'Priorize duas funções com 5 pontos.',
      'Mapa 3, agenda 2, vídeo 4. O orçamento é fixo.',
      'Mapa + agenda',
      'Vídeo + mapa',
      'Agenda + vídeo',
    ],
    [
      'Escolha dois recursos com 8 pontos.',
      'Catálogo 5, favoritos 3, câmera 6.',
      'Catálogo + favoritos',
      'Câmera + favoritos',
      'Catálogo + câmera',
    ],
    [
      'Monte o lançamento com 6 pontos.',
      'Busca 4, filtros 2, transmissão 5.',
      'Busca + filtros',
      'Busca + transmissão',
      'Transmissão + filtros',
    ],
  ],
};
function puzzle(kind: string, variant: number, role: number) {
  return puzzles[kind === 'dupla' && role === 1 ? 'teste' : kind][variant % 3];
}
export function brief(kind: string, variant: number, role = 0): Brief {
  if (kind === 'menu') return menu;
  const [hint, example, ...options] = puzzle(kind, variant, role);
  const order = (variant + kind.length + role) % options.length;
  return { hint, example, options: [...options.slice(order), ...options.slice(0, order)] };
}
export function correct(kind: string, variant: number, role: number, answer: string) {
  return kind === 'menu' ? menu.options.includes(answer) : puzzle(kind, variant, role)[2] === answer;
}
