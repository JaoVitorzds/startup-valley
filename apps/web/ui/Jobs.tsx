import { useEffect, useState } from 'react';
import { brief } from '../../../packages/content/jobs';
import { economy, type Job } from '../../../packages/shared/index';
import { Icon, money, number, Panel, PanelButtons, PixelButton } from './elements';
import type { RoomPanelProps } from './RoomPanels';

type Contract = (typeof economy.jobs)[number];

export function useServerNow(now: number, running: boolean) {
  const [clock, setClock] = useState(now);
  useEffect(() => {
    setClock(now);
    if (!running) return;
    const origin = performance.now();
    const timer = window.setInterval(() => setClock(now + performance.now() - origin), 250);
    return () => window.clearInterval(timer);
  }, [now, running]);
  return clock;
}

export function JobsPanel(props: RoomPanelProps) {
  const { state, panel, busy, close, open } = props;
  const { place, me, company } = state;
  const isStudio = place.kind === 'studio';
  const job = isStudio ? (company?.job ?? state.job) : state.job;
  const catalogue = economy.jobs.filter((contract) =>
    isStudio ? contract.minStudio > 0 : contract.minStudio === 0,
  );
  const contract = economy.jobs.find((item) => item.id === (job?.kind ?? panel.id));
  const mayUse =
    place.kind === 'home' ? state.editable : isStudio && (state.editable || !!job?.people.includes(me.id));
  const title = isStudio ? 'Posto de trabalho' : 'Computador do apê';
  return (
    <Panel title={title} icon={isStudio ? 'rocket' : 'cup'} onClose={close}>
      {!mayUse ? (
        <p>Este posto pertence à sala. Quem tem um projeto atribuído pode trabalhar aqui.</p>
      ) : contract ? (
        <>
          {!job && (
            <PanelButtons>
              <PixelButton onClick={() => open('jobs')}>Ver todos os trabalhos</PixelButton>
            </PanelButtons>
          )}
          <ContractDetails key={job?.id ?? contract.id} {...props} contract={contract} job={job} />
        </>
      ) : (
        <div className="sv-contract-list">
          {catalogue.map((item) => {
            const unavailable =
              item.id === 'menu'
                ? me.menu
                  ? 'Já entregue no café.'
                  : 'Fale com a barista para pegar o pedido.'
                : item.minStudio > place.tier
                  ? 'Disponível a partir do estúdio ampliado.'
                  : '';
            return (
              <article key={item.id} className="sv-card">
                <h3>{item.name}</h3>
                <p>
                  {item.seconds} s · {money(item.walletEach)} por pessoa · {item.xpEach} XP
                  {item.players > 1 && ' · 2 pessoas'}
                </p>
                {item.players > 1 && <p>Cada pessoa trabalha em um posto diferente do estúdio.</p>}
                {item.treasury > 0 && (
                  <small>
                    {money(item.treasury)} para o caixa · {item.rep} de reputação
                  </small>
                )}
                {unavailable ? (
                  <p>{unavailable}</p>
                ) : (
                  <PanelButtons>
                    <PixelButton variant="primary" onClick={() => open('jobs', item.id)} disabled={busy}>
                      Ver briefing
                    </PixelButton>
                  </PanelButtons>
                )}
              </article>
            );
          })}
        </div>
      )}
    </Panel>
  );
}

function ContractDetails({
  contract,
  job,
  state,
  actors,
  act,
  busy,
  close,
}: RoomPanelProps & { contract: Contract; job?: Job }) {
  const { place, me, company } = state;
  const now = useServerNow(state.now, !!job?.start);
  const [choice, setChoice] = useState('');
  const [staff, setStaff] = useState('');
  const [target, setTarget] = useState('');
  const [optIn, setOptIn] = useState(false);
  const [cancel, setCancel] = useState(false);
  const role = job?.people.indexOf(me.id) === 1 ? 1 : 0;
  const instructions = brief(contract.id, job?.variant ?? me.history.length % 3, role);
  const paired = contract.players === 2;
  const hasMyChoice = !!job?.choices[me.id];
  const participating = !job || job.people.includes(me.id);
  const assigned = economy.staff.find((item) => item.id === (job?.staff ?? staff));
  const duration = Math.ceil(
    contract.seconds * (assigned?.effect === 'timePercent' ? 1 + assigned.value / 100 : 1),
  );
  const cash =
    contract.treasury + (assigned?.effect === 'treasury' ? assigned.value : 0) - (assigned?.perJob ?? 0);
  const rep = contract.rep + (assigned?.effect === 'rep' ? assigned.value : 0);
  const peerOptions = Array.from(
    new Map(
      [...(company?.members ?? []), ...actors]
        .filter((person) => person.id !== me.id && !me.blocked.includes(person.id))
        .map((person) => [person.id, person]),
    ).values(),
  );
  const enoughStations =
    place.items.filter((item) => item.kind === 'posto' && item.x !== null).length >= contract.players;
  const ready = !!job?.start && now >= job.end;
  const remaining = job?.start ? Math.max(0, Math.ceil((job.end - now) / 1000)) : 0;
  const published = job?.published.includes(me.id) ?? false;
  const count = Object.keys(job?.choices ?? {}).length;
  const canCancel = job && (participating || (!!job.start && now >= job.end + 300_000));
  return (
    <article className="sv-contract">
      <header className="sv-contract-title">
        <Icon name={contract.id === 'menu' ? 'cup' : contract.id === 'site' ? 'leaf' : 'rocket'} size={32} />
        <div>
          <h3>{contract.name}</h3>
          <p>
            {duration} s · {money(contract.walletEach)} e {contract.xpEach} XP por pessoa
          </p>
        </div>
      </header>
      {paired && <p>Cada pessoa usa um posto diferente do estúdio para contribuir e publicar.</p>}
      {contract.treasury > 0 && (
        <div className="sv-ledger">
          <span>
            Caixa <strong>+{money(cash)}</strong>
          </span>
          <span>
            Reputação <strong>+{number.format(rep)}</strong>
          </span>
          {assigned && <small>Comissão incluída · {assigned.name}</small>}
        </div>
      )}
      {job && (job.start || hasMyChoice || !participating) ? (
        <div className="sv-job-status">
          <strong>
            {ready
              ? published
                ? 'Sua parte foi confirmada'
                : 'Pronto para entregar'
              : job.start
                ? `${remaining} s restantes`
                : 'Aguardando a segunda contribuição'}
          </strong>
          {paired && (
            <p>
              {count}/2 contribuições · {job.published.length}/2 publicações
            </p>
          )}
          {!!job.start && (
            <progress
              max={Math.max(1, job.end - job.start)}
              value={Math.min(Math.max(0, now - job.start), job.end - job.start)}
              aria-label="Progresso do trabalho"
            />
          )}
          {hasMyChoice && <p>Sua contribuição: {job.choices[me.id]}</p>}
        </div>
      ) : (
        <>
          <div className="sv-dialogue">
            <strong>{instructions.hint}</strong>
            <p>{instructions.example}</p>
          </div>
          <fieldset className="sv-choices">
            <legend>Sua decisão</legend>
            {instructions.options.map((option) => (
              <label key={option}>
                <input
                  type="radio"
                  name="brief-choice"
                  value={option}
                  checked={choice === option}
                  onChange={() => setChoice(option)}
                />{' '}
                {option}
              </label>
            ))}
          </fieldset>
          {contract.id === 'menu' && choice && (
            <div
              className={`sv-menu-paper sv-menu-preview ${choice === 'Fotos maiores' ? 'sv-menu-preview-photo' : 'sv-menu-preview-text'}`}
            >
              <Icon name="cup" size={32} />
              <div>
                <strong>Café coado</strong>
                <p>Na xícara da casa</p>
              </div>
            </div>
          )}
          {!job && contract.treasury > 0 && company && company.staff.length > 0 && (
            <label className="sv-field">
              Alocar funcionário
              <select value={staff} onChange={(event) => setStaff(event.target.value)}>
                <option value="">Sem alocação</option>
                {economy.staff
                  .filter((item) => company.staff.includes(item.id))
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} · {money(item.perJob)} na entrega
                    </option>
                  ))}
              </select>
            </label>
          )}
          {!job && paired && (
            <>
              <label className="sv-field">
                Pessoa convidada
                <select value={target} onChange={(event) => setTarget(event.target.value)}>
                  <option value="">Escolha alguém</option>
                  {peerOptions.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name}
                    </option>
                  ))}
                </select>
              </label>
              {peerOptions.length === 0 && (
                <p>Convide uma pessoa da sala ou funde em sociedade para ter com quem trabalhar.</p>
              )}
              <label className="sv-check">
                <input type="checkbox" checked={optIn} onChange={(event) => setOptIn(event.target.checked)} />{' '}
                Exibir o lançamento no salão
              </label>
            </>
          )}
          {!enoughStations && (
            <p>
              Instale {contract.players === 1 ? 'um posto livre' : 'dois postos livres'} para iniciar o
              trabalho.
            </p>
          )}
          <PanelButtons>
            <PixelButton
              variant="primary"
              disabled={busy || !choice || !enoughStations || (!job && paired && !target)}
              onClick={async () => {
                if (
                  await act({
                    type: 'start',
                    kind: contract.id,
                    choice,
                    staff: staff || undefined,
                    target: target || undefined,
                    optIn,
                  })
                )
                  setChoice('');
              }}
            >
              {paired && !job
                ? 'Convidar para o projeto'
                : paired
                  ? 'Enviar contribuição'
                  : 'Começar trabalho'}
            </PixelButton>
          </PanelButtons>
        </>
      )}
      {job && ready && participating && !published && (
        <PanelButtons>
          <PixelButton
            variant="primary"
            disabled={busy}
            onClick={async () => {
              if (await act({ type: 'publish', id: job.id })) close();
            }}
          >
            {!paired ? 'Entregar' : 'Publicar'}
          </PixelButton>
        </PanelButtons>
      )}
      {job &&
        canCancel &&
        (cancel ? (
          <div className="sv-card">
            <p>Cancelar encerra este trabalho e libera os postos.</p>
            <PanelButtons>
              <PixelButton onClick={() => setCancel(false)}>Continuar trabalho</PixelButton>
              <PixelButton
                variant="danger"
                disabled={busy}
                onClick={async () => {
                  if (await act({ type: 'cancel', id: job.id })) close();
                }}
              >
                Confirmar cancelamento
              </PixelButton>
            </PanelButtons>
          </div>
        ) : (
          <PanelButtons>
            <PixelButton variant="quiet" onClick={() => setCancel(true)}>
              Cancelar trabalho
            </PixelButton>
          </PanelButtons>
        ))}
    </article>
  );
}
