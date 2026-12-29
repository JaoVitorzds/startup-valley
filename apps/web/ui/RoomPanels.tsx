import { useState } from 'react';
import {
  economy,
  type Action,
  type Actor,
  type Item,
  type Reply,
  type State,
} from '../../../packages/shared/index';
import { Icon, money, Panel, PanelButtons, PixelButton, Portrait } from './elements';
import { FurniturePanel, ShopPanel, ExpansionPanel, furnitureName } from './Furniture';
import { JobsPanel } from './Jobs';

export type RoomPanel =
  | 'company'
  | 'bag'
  | 'decorate'
  | 'jobs'
  | 'found'
  | 'directory'
  | 'invites'
  | 'person'
  | 'expansion'
  | 'shop'
  | 'community';
export type RoomPanelProps = {
  panel: { name: string; id?: string };
  state: State;
  actors: Actor[];
  act: (action: Action) => Promise<Reply | undefined>;
  close: () => void;
  open: (name: RoomPanel | 'link' | 'lift', id?: string) => void;
  busy: boolean;
  beginEdit: (item: Item) => void;
  undo?: () => void;
};

export function RoomPanels(props: RoomPanelProps) {
  switch (props.panel.name) {
    case 'found':
      return <FoundPanel {...props} />;
    case 'person':
      return <PersonPanel key={props.panel.id} {...props} />;
    case 'directory':
      return <DirectoryPanel {...props} />;
    case 'invites':
      return <InvitesPanel {...props} />;
    case 'company':
      return <CompanyPanel {...props} />;
    case 'jobs':
      return <JobsPanel {...props} />;
    case 'bag':
    case 'decorate':
      return <FurniturePanel {...props} />;
    case 'shop':
      return <ShopPanel {...props} />;
    case 'expansion':
      return <ExpansionPanel {...props} />;
    case 'community':
      return <CommunityPanel {...props} />;
    default:
      return null;
  }
}

function FoundPanel({ state, actors, open, close, act, busy, panel }: RoomPanelProps) {
  const [name, setName] = useState('');
  const [partner, setPartner] = useState(panel.id ?? '');
  const peers = actors.filter((person) => person.id !== state.me.id && !state.me.blocked.includes(person.id));
  const invite = !!partner;
  return (
    <Panel title="Abrir um estúdio" icon="rocket" onClose={close}>
      <p>
        Seu primeiro espaço de trabalho fica no 2º andar. Você começa com dois postos e pode convidar alguém
        agora ou depois.
      </p>
      <form
        className="sv-form"
        onSubmit={async (event) => {
          event.preventDefault();
          if (invite) {
            if (await act({ type: 'invite', kind: 'partner', text: name.trim(), target: partner }))
              open('invites');
          } else if (await act({ type: 'found', text: name.trim() })) {
            close();
            await act({ type: 'walk', target: 'lift' });
          }
        }}
      >
        <label>
          Nome da empresa
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            minLength={2}
            maxLength={28}
            required
          />
        </label>
        <label>
          Fundação
          <select value={partner} onChange={(event) => setPartner(event.target.value)}>
            <option value="">Fundar por conta própria</option>
            {peers.map((person) => (
              <option key={person.id} value={person.id}>
                Convidar {person.name}
              </option>
            ))}
          </select>
        </label>
        {name.trim() && (
          <div className="sv-menu-paper">
            <Icon name="rocket" size={24} />
            <strong>{name.trim()}</strong>
            <span>{invite ? 'Dois fundadores com os mesmos direitos' : 'Oficina · 2º andar'}</span>
          </div>
        )}
        {invite && (
          <p>
            Os sócios compartilham o caixa, confirmam gastos separadamente e podem encerrar a própria
            participação. O acesso à casa é individual.
          </p>
        )}
        {invite && !state.me.linked && (
          <PanelButtons>
            <PixelButton onClick={() => open('link')}>Vincular conta para convidar</PixelButton>
          </PanelButtons>
        )}
        <PanelButtons>
          <PixelButton
            variant="primary"
            type="submit"
            disabled={busy || name.trim().length < 2 || (invite && !state.me.linked)}
          >
            {invite ? 'Enviar convite de sociedade' : 'Fundar empresa'}
          </PixelButton>
        </PanelButtons>
      </form>
    </Panel>
  );
}

function PersonPanel({ state, actors, open, close, act, busy, panel }: RoomPanelProps) {
  const person = actors.find((actor) => actor.id === panel.id);
  const [report, setReport] = useState(false);
  const [reason, setReason] = useState('');
  const [kick, setKick] = useState(false);
  const me = state.me;
  const studio = state.place.kind === 'studio';
  const isPartner = state.company?.members.some((member) => member.id === person?.id);
  const canKick = state.editable && state.place.kind !== 'lobby' && !(studio && isPartner);
  const canInvitePartner = !isPartner && (state.company?.members.length ?? 0) < 2;
  const blocked = !!person && me.blocked.includes(person.id);
  const muted = !!person && me.muted.includes(person.id);
  return (
    <Panel title={person?.name ?? 'Jogador'} icon="chat" onClose={close}>
      {person && person.id !== state.me.id ? (
        <>
          <div className="sv-person">
            <Portrait look={person.look} />
            <div>
              <strong>{person.name}</strong>
              <p>{isPartner ? 'Sócio da sua empresa' : 'Na mesma sala'}</p>
            </div>
          </div>
          {!blocked && (
            <PanelButtons>
              <PixelButton disabled={busy} onClick={() => void act({ type: 'wave', target: person.id })}>
                Acenar
              </PixelButton>
              <PixelButton disabled={busy} onClick={() => void act({ type: 'coffee', target: person.id })}>
                Compartilhar café
              </PixelButton>
            </PanelButtons>
          )}
          {!blocked && (
            <PanelButtons>
              <PixelButton
                disabled={busy}
                onClick={() => void act({ type: 'invite', kind: 'visit', target: person.id, text: 'home' })}
              >
                Convidar para o apê
              </PixelButton>
              {state.company && !isPartner && (
                <PixelButton
                  disabled={busy}
                  onClick={() =>
                    void act({ type: 'invite', kind: 'visit', target: person.id, text: 'studio' })
                  }
                >
                  Convidar para o estúdio
                </PixelButton>
              )}
              {canInvitePartner && (
                <PixelButton
                  disabled={busy}
                  onClick={async () => {
                    if (!me.linked) open('link');
                    else if (state.company) await act({ type: 'invite', kind: 'partner', target: person.id });
                    else open('found', person.id);
                  }}
                >
                  {me.linked ? 'Convidar para sociedade' : 'Vincular conta e convidar'}
                </PixelButton>
              )}
            </PanelButtons>
          )}
          <PanelButtons>
            <PixelButton disabled={busy} onClick={() => void act({ type: 'mute', target: person.id })}>
              {muted ? 'Reativar falas' : 'Silenciar'}
            </PixelButton>
            <PixelButton disabled={busy} onClick={() => void act({ type: 'block', target: person.id })}>
              {blocked ? 'Desbloquear' : 'Bloquear'}
            </PixelButton>
            {!report && (
              <PixelButton variant="quiet" onClick={() => setReport(true)}>
                Denunciar
              </PixelButton>
            )}
            {canKick && !kick && (
              <PixelButton variant="quiet" onClick={() => setKick(true)}>
                Retirar da sala
              </PixelButton>
            )}
          </PanelButtons>
          {report && (
            <form
              className="sv-form"
              onSubmit={async (event) => {
                event.preventDefault();
                if (await act({ type: 'report', target: person.id, text: reason.trim() })) {
                  setReport(false);
                  setReason('');
                }
              }}
            >
              <label>
                Descreva o que aconteceu
                <textarea
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  maxLength={180}
                  required
                />
              </label>
              <PanelButtons>
                <PixelButton variant="danger" type="submit" disabled={busy || !reason.trim()}>
                  Enviar denúncia
                </PixelButton>
                <PixelButton onClick={() => setReport(false)}>Cancelar</PixelButton>
              </PanelButtons>
            </form>
          )}
          {kick && (
            <div className="sv-card">
              <p>Retirar {person.name} e revogar seu acesso à sala?</p>
              <PanelButtons>
                <PixelButton
                  variant="danger"
                  disabled={busy}
                  onClick={async () => {
                    if (await act({ type: 'kick', target: person.id })) close();
                  }}
                >
                  Confirmar saída
                </PixelButton>
                <PixelButton onClick={() => setKick(false)}>Cancelar</PixelButton>
              </PanelButtons>
            </div>
          )}
        </>
      ) : (
        <p>Essa pessoa já saiu.</p>
      )}
    </Panel>
  );
}

function DirectoryPanel({ state, open, close, act, busy }: RoomPanelProps) {
  return (
    <Panel title="Visitar" icon="lift" onClose={close}>
      <PanelButtons>
        <PixelButton onClick={() => open('invites')}>Meus convites</PixelButton>
      </PanelButtons>
      {state.directory.length ? (
        <div className="sv-room-list">
          {state.directory.map((room) => (
            <article key={room.id} className="sv-card sv-inline-card">
              <Icon
                name={room.id.startsWith('studio-') ? 'rocket' : room.id.startsWith('home-') ? 'leaf' : 'cup'}
                size={30}
              />
              <div>
                <h3>{room.name}</h3>
                <small>
                  {room.count}/20 pessoas{room.id === state.place.id ? ' · Você está aqui' : ''}
                </small>
              </div>
              <PixelButton
                variant="primary"
                disabled={busy || room.id === state.place.id || room.count >= 20}
                onClick={async () => {
                  if (await act({ type: 'travel', id: room.id })) close();
                }}
              >
                {room.count >= 20 ? 'Lotado' : 'Visitar'}
              </PixelButton>
            </article>
          ))}
        </div>
      ) : (
        <p>As salas abertas aparecem aqui. Visitas privadas chegam por convite.</p>
      )}
      {state.editable && state.place.kind !== 'lobby' && (
        <AccessSettings state={state} act={act} busy={busy} />
      )}
    </Panel>
  );
}

const inviteDescription = { visit: 'Visita', partner: 'Sociedade', dupla: 'Projeto em dupla' };
function InvitesPanel({ state, open, close, act, busy }: RoomPanelProps) {
  return (
    <Panel title="Convites" icon="chat" onClose={close}>
      <h3>Recebidos</h3>
      {state.invites.length === 0 && <p>Seus convites vão aparecer aqui.</p>}
      {state.invites.map((invite) => (
        <article key={invite.id} className="sv-card">
          <h3>
            {inviteDescription[invite.kind]} · {invite.label}
          </h3>
          <p>De {invite.name}</p>
          {invite.kind === 'partner' && (
            <p>
              Você vira cofundador e compartilha decisões e caixa. Para gastar ou dispensar alguém, os dois
              precisam concordar.
            </p>
          )}
          {invite.kind === 'dupla' && (
            <p>Ajude a testar o fluxo no estúdio e confirme sua publicação quando o trabalho acabar.</p>
          )}
          <PanelButtons>
            {invite.kind === 'partner' && !state.me.linked ? (
              <PixelButton variant="primary" onClick={() => open('link')}>
                Vincular conta
              </PixelButton>
            ) : (
              <PixelButton
                variant="primary"
                disabled={busy}
                onClick={async () => {
                  if (await act({ type: 'accept', id: invite.id })) {
                    if (invite.kind === 'partner') open('company');
                    else close();
                  }
                }}
              >
                Aceitar
              </PixelButton>
            )}
            <PixelButton disabled={busy} onClick={() => void act({ type: 'reject', id: invite.id })}>
              Recusar
            </PixelButton>
          </PanelButtons>
        </article>
      ))}
      {state.outgoing.length > 0 && (
        <>
          <h3>Enviados</h3>
          {state.outgoing.map((invite) => (
            <article key={invite.id} className="sv-card sv-inline-card">
              <div>
                <h3>{inviteDescription[invite.kind]}</h3>
                <p>{invite.label}</p>
              </div>
              <PixelButton disabled={busy} onClick={() => void act({ type: 'revoke', id: invite.id })}>
                Revogar
              </PixelButton>
            </article>
          ))}
        </>
      )}
    </Panel>
  );
}

function AccessSettings({ state, act, busy }: Pick<RoomPanelProps, 'state' | 'act' | 'busy'>) {
  return (
    <div className="sv-card">
      <h3>Quem pode visitar esta sala</h3>
      <label className="sv-field">
        Visibilidade
        <select
          value={state.place.access}
          disabled={busy}
          onChange={(event) => void act({ type: 'access', kind: event.target.value })}
        >
          <option value="private">Privada</option>
          <option value="invite">Por convite</option>
          <option value="open">Aberta</option>
        </select>
      </label>
      <small>
        {state.place.access === 'private'
          ? 'O espaço fica fora do diretório.'
          : state.place.access === 'invite'
            ? 'Visitas entram com um convite temporário.'
            : 'A sala aparece no diretório de visitas.'}
      </small>
    </div>
  );
}

const staffEffect: Record<string, string> = {
  nina: 'Adiciona 60 VC ao caixa por projeto.',
  rui: 'Reduz o tempo de trabalho em 20%.',
  bia: 'Adiciona 10 de reputação por projeto.',
};
function CompanyPanel({ state, actors, close, open, act, busy, panel }: RoomPanelProps) {
  const { company, place, editable, me } = state;
  const tab = panel.id ?? 'summary';
  const studio = !!company && place.kind === 'studio' && editable;
  const shared = (company?.members.length ?? 0) > 1;
  const [confirm, setConfirm] = useState<string>();
  if (!company || (place.kind === 'studio' && !editable))
    return (
      <Panel title="Mural do estúdio" icon="rocket" onClose={close}>
        <p>
          {place.kind === 'studio'
            ? 'O mural financeiro está disponível para quem administra este estúdio.'
            : 'Uma empresa ganha um espaço de trabalho com dois postos no 2º andar.'}
        </p>
        {!company && place.kind !== 'studio' && (
          <PanelButtons>
            <PixelButton variant="primary" onClick={() => open('found')}>
              Fundar empresa
            </PixelButton>
          </PanelButtons>
        )}
      </Panel>
    );
  const people = studio
    ? actors.filter((actor) => !company.members.some((member) => member.id === actor.id))
    : [];
  const slots = economy.studio[company.tier - 1]?.staffSlots ?? 1;
  const station = place.items.find((item) => item.kind === 'posto' && item.x !== null);
  return (
    <Panel title={company.name} icon="rocket" onClose={close}>
      <div className="sv-ledger">
        <span>
          Caixa da empresa <strong>{money(company.cash)}</strong>
        </span>
        <span>
          Reputação <strong>{company.rep}</strong>
        </span>
      </div>
      <nav aria-label="Mural da empresa" className="sv-studio-tabs">
        {[
          ['summary', 'Estúdio'],
          ['staff', 'Equipe'],
          ['proposals', `Propostas (${company.proposals.length})`],
          ['history', 'Portfólio'],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-current={tab === key ? 'page' : undefined}
            onClick={() => {
              setConfirm(undefined);
              open('company', key);
            }}
          >
            {label}
          </button>
        ))}
      </nav>
      {tab === 'summary' && (
        <>
          <div className="sv-members">
            {company.members.map((member) => (
              <div key={member.id}>
                <Portrait look={member.look} />
                <span>
                  <strong>{member.name}</strong>
                  <small>{member.id === me.id ? 'Você · Cofundador' : 'Cofundador'}</small>
                </span>
              </div>
            ))}
          </div>
          <PanelButtons>
            {studio ? (
              <>
                <PixelButton
                  variant="primary"
                  disabled={busy || !station}
                  onClick={async () => {
                    if (station) {
                      close();
                      await act({ type: 'walk', target: station.id });
                    }
                  }}
                >
                  Ir ao posto de trabalho
                </PixelButton>
                <PixelButton onClick={() => open('expansion')}>Ampliar estúdio</PixelButton>
              </>
            ) : (
              <PixelButton
                variant="primary"
                disabled={busy}
                onClick={async () => {
                  close();
                  await act({ type: 'walk', target: 'lift' });
                }}
              >
                Ir ao elevador
              </PixelButton>
            )}
            <PixelButton onClick={() => open('invites')}>Convites</PixelButton>
          </PanelButtons>
          {studio && !station && <p>Coloque um posto para começar um projeto.</p>}
          {studio && <AccessSettings state={state} act={act} busy={busy} />}
          {people.length > 0 && (
            <div className="sv-card">
              <h3>Visitantes</h3>
              <PanelButtons>
                {people.map((person) => (
                  <PixelButton key={person.id} onClick={() => open('person', person.id)}>
                    {person.name}
                  </PixelButton>
                ))}
              </PanelButtons>
            </div>
          )}
          {confirm === 'leave' ? (
            <div className="sv-card">
              <p>
                O caixa, os móveis e os projetos ficam na empresa. Se você for a última pessoa, ela será
                arquivada.
              </p>
              <PanelButtons>
                <PixelButton
                  disabled={busy}
                  variant="danger"
                  onClick={async () => {
                    if (await act({ type: 'leave' })) close();
                  }}
                >
                  Confirmar saída
                </PixelButton>
                <PixelButton onClick={() => setConfirm(undefined)}>Voltar</PixelButton>
              </PanelButtons>
            </div>
          ) : (
            <PanelButtons>
              <PixelButton variant="quiet" onClick={() => setConfirm('leave')}>
                Sair da empresa
              </PixelButton>
            </PanelButtons>
          )}
        </>
      )}
      {tab === 'staff' && (
        <>
          <p>
            {company.staff.length}/{slots} vagas preenchidas. A comissão é descontada do prêmio quando a
            entrega é concluída.
          </p>
          {!studio && <p>Entre no seu estúdio para contratar ou dispensar.</p>}
          {company.job && <p>Conclua o projeto ativo para mudar a equipe.</p>}
          {economy.staff.map((person) => {
            const hired = company.staff.includes(person.id);
            const canHire = company.staff.length < slots && company.cash >= person.fee;
            return (
              <article key={person.id} className="sv-card">
                <h3>
                  {person.name} · {person.role}
                </h3>
                <p>{staffEffect[person.id]}</p>
                <small>
                  {!hired && `${money(person.fee)} na contratação · `}
                  {money(person.perJob)} por entrega
                </small>
                {hired && confirm === person.id ? (
                  <>
                    <p>
                      Dispensar {person.name} encerra as alocações futuras. A taxa inicial fica com o
                      funcionário.
                    </p>
                    <PanelButtons>
                      <PixelButton
                        variant="danger"
                        disabled={busy || !studio || !!company.job}
                        onClick={async () => {
                          if (await act({ type: 'fire', kind: person.id })) setConfirm(undefined);
                        }}
                      >
                        {shared ? 'Propor dispensa' : 'Confirmar dispensa'}
                      </PixelButton>
                      <PixelButton onClick={() => setConfirm(undefined)}>Cancelar</PixelButton>
                    </PanelButtons>
                  </>
                ) : (
                  <PanelButtons>
                    {hired ? (
                      <PixelButton
                        disabled={busy || !studio || !!company.job}
                        onClick={() => setConfirm(person.id)}
                      >
                        Dispensar
                      </PixelButton>
                    ) : (
                      <PixelButton
                        variant="primary"
                        disabled={busy || !studio || !!company.job || !canHire}
                        onClick={() => void act({ type: 'hire', kind: person.id })}
                      >
                        {shared ? 'Propor contratação' : 'Contratar'}
                      </PixelButton>
                    )}
                  </PanelButtons>
                )}
                {!hired && !canHire && (
                  <small>
                    {company.staff.length >= slots ? 'Sem vagas disponíveis.' : 'Caixa insuficiente.'}
                  </small>
                )}
              </article>
            );
          })}
        </>
      )}
      {tab === 'proposals' &&
        (company.proposals.length ? (
          company.proposals.map((proposal) => {
            const operation = proposal.op.type;
            const author = company.members.find((member) => member.id === proposal.by);
            const item =
              operation === 'buy'
                ? furnitureName(proposal.op.kind)
                : economy.staff.find((person) => person.id === proposal.op.kind)?.name;
            const label =
              { buy: 'Comprar', hire: 'Contratar', fire: 'Dispensar', expand: 'Ampliar estúdio' }[
                operation as 'buy' | 'hire' | 'fire' | 'expand'
              ] ?? 'Operação';
            return (
              <article key={proposal.id} className="sv-card">
                <h3>
                  {label} {item}
                </h3>
                <p>
                  {money(proposal.cost)} · Proposta de {author?.name ?? 'sócio'}
                </p>
                <small>Válida até {new Date(proposal.expires).toLocaleString('pt-BR')}</small>
                <PanelButtons>
                  {proposal.by !== me.id && (
                    <PixelButton
                      variant="primary"
                      disabled={busy}
                      onClick={() => void act({ type: 'approve', id: proposal.id })}
                    >
                      Aprovar
                    </PixelButton>
                  )}
                  <PixelButton disabled={busy} onClick={() => void act({ type: 'deny', id: proposal.id })}>
                    {proposal.by === me.id ? 'Retirar proposta' : 'Recusar'}
                  </PixelButton>
                </PanelButtons>
              </article>
            );
          })
        ) : (
          <p>Não há gastos aguardando aprovação.</p>
        ))}
      {tab === 'history' && <History items={company.history} />}
    </Panel>
  );
}

function History({ items }: { items: string[] }) {
  const counts = new Map<string, number>();
  const entries = items.map((text) => {
    const count = (counts.get(text) ?? 0) + 1;
    counts.set(text, count);
    return { text, id: text + '#' + count };
  });
  return items.length ? (
    <ul className="sv-history">
      {entries.reverse().map(({ id, text: entry }) => (
        <li key={id}>{entry}</li>
      ))}
    </ul>
  ) : (
    <p>Os trabalhos entregues vão aparecer aqui.</p>
  );
}

function CommunityPanel({ state, actors, act, busy, close, open }: RoomPanelProps) {
  return (
    <Panel title="Vizinhança" icon="chat" onClose={close}>
      <p>
        Respeite a vizinhança. Use as ações de cada pessoa para silenciar, bloquear ou enviar uma denúncia.
      </p>
      <div className="sv-members">
        {actors
          .filter((person) => person.id !== state.me.id)
          .map((person) => (
            <button
              key={person.id}
              type="button"
              className="sv-neighbor"
              onClick={() => open('person', person.id)}
            >
              <Portrait look={person.look} />
              <strong>{person.name}</strong>
            </button>
          ))}
      </div>
      {actors.length <= 1 && <p>Você está só nesta sala.</p>}
      {[...new Set([...state.me.muted, ...state.me.blocked])].map((id) => {
        const person = actors.find((actor) => actor.id === id);
        return (
          <article key={id} className="sv-card">
            <h3>{person?.name ?? 'Jogador fora da sala'}</h3>
            <PanelButtons>
              {state.me.muted.includes(id) && (
                <PixelButton disabled={busy} onClick={() => void act({ type: 'mute', target: id })}>
                  Reativar falas
                </PixelButton>
              )}
              {state.me.blocked.includes(id) && (
                <PixelButton disabled={busy} onClick={() => void act({ type: 'block', target: id })}>
                  Desbloquear
                </PixelButton>
              )}
            </PanelButtons>
          </article>
        );
      })}
      {state.me.history.length > 0 && (
        <>
          <h3>Meu histórico</h3>
          <History items={state.me.history} />
        </>
      )}
    </Panel>
  );
}
