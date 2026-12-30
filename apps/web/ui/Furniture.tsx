import { economy, type Item, type Place } from '../../../packages/shared/index';
import { invalid, expandedItem } from '../../../packages/shared/grid';
import { Icon, money, number, Panel, PanelButtons, PixelButton } from './elements';
import type { RoomPanelProps } from './RoomPanels';

export const furniture = (kind: string) => economy.items.find((item) => item[0] === kind);
export const furnitureName = (kind?: string) => furniture(kind ?? '')?.[1] ?? 'Móvel';
const roomWallet = ({ state }: RoomPanelProps) =>
  state.place.kind === 'studio' ? (state.company?.cash ?? 0) : state.me.wallet;

function FurnitureImage({ kind, rot = 0 }: { kind: string; rot?: number }) {
  return (
    <figure className="sv-furniture-image">
      <img src={`/art/${kind}-${rot}.png`} alt="" draggable={false} />
    </figure>
  );
}

export function FurniturePanel(props: RoomPanelProps) {
  const { panel, state, open, close, busy, act, beginEdit, undo } = props;
  const { place, editable, company } = state;
  const storage = panel.name === 'bag';
  const studio = place.kind === 'studio';
  const title = storage ? 'Mochila' : 'Decorar';
  const editablePlace = editable && place.kind !== 'lobby';
  const items = editablePlace
    ? place.items.filter((item) =>
        storage ? item.x === null : item.x !== null && (!panel.id || item.id === panel.id),
      )
    : [];
  const hasStation = place.items.some((item) => item.kind === 'posto' && item.x !== null);
  return (
    <Panel title={title} icon={storage ? 'bag' : 'hammer'} onClose={close}>
      {editablePlace ? (
        <>
          <p>
            {studio ? 'Móveis da empresa' : 'Meus móveis'} · {items.length}{' '}
            {items.length === 1 ? 'peça' : 'peças'}
          </p>
          <PanelButtons>
            <PixelButton variant="primary" onClick={() => open('shop')}>
              Loja de móveis
            </PixelButton>
            <PixelButton onClick={() => open(storage ? 'decorate' : 'bag')}>
              {storage ? 'Móveis no piso' : 'Móveis guardados'}
            </PixelButton>
            <PixelButton onClick={() => open('expansion')}>Ampliar espaço</PixelButton>
            {!storage && undo && (
              <PixelButton onClick={undo} disabled={busy}>
                Desfazer
              </PixelButton>
            )}
          </PanelButtons>
          {!hasStation && place.items.some((item) => item.kind === 'posto' && item.x === null) && (
            <div className="sv-card">
              <p>Seu posto está na mochila. Recoloque-o para voltar a trabalhar.</p>
              <PanelButtons>
                <PixelButton disabled={busy} onClick={() => void act({ type: 'restore' })}>
                  Recolocar posto
                </PixelButton>
              </PanelButtons>
            </div>
          )}
          {items.length === 0 ? (
            <p>
              {storage
                ? 'Os móveis guardados aparecem aqui.'
                : 'Escolha um móvel da mochila para colocar no piso.'}
            </p>
          ) : (
            <div className="sv-furniture-list">
              {items.map((item) => (
                <article key={item.id} className="sv-card sv-inline-card">
                  <FurnitureImage kind={item.kind} rot={item.rot} />
                  <div>
                    <h3>{furnitureName(item.kind)}</h3>
                    <PanelButtons>
                      <PixelButton variant="primary" onClick={() => beginEdit(item)} disabled={busy}>
                        {storage ? 'Posicionar' : 'Mover'}
                      </PixelButton>
                      {!storage && (
                        <PixelButton
                          onClick={() => void act({ type: 'store', id: item.id, v: item.v })}
                          disabled={busy}
                        >
                          Guardar
                        </PixelButton>
                      )}
                    </PanelButtons>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <p>
            {place.kind === 'lobby'
              ? 'Abra a mochila no seu apê para encontrar e colocar seus móveis.'
              : 'Somente quem administra esta sala pode mover os móveis daqui.'}
          </p>
          <PanelButtons>
            <PixelButton
              variant="primary"
              onClick={async () => {
                close();
                await act({ type: 'walk', target: 'lift' });
              }}
              disabled={busy}
            >
              Ir ao elevador
            </PixelButton>
          </PanelButtons>
        </>
      )}
      {editablePlace && studio && company && (
        <p className="sv-muted">Caixa da empresa: {money(company.cash)}</p>
      )}
    </Panel>
  );
}

export function ShopPanel(props: RoomPanelProps) {
  const { state, close, busy, open, act, panel } = props;
  const { place, company, editable } = state;
  const studio = place.kind === 'studio';
  const sharedSpending = studio && (company?.members.length ?? 0) > 1;
  const wallet = roomWallet(props);
  return (
    <Panel title="Loja de móveis" icon="bag" onClose={close}>
      {editable && place.kind !== 'lobby' ? (
        <>
          <div className="sv-ledger">
            <span>
              {studio ? 'Caixa da empresa' : 'Minha carteira'} <strong>{money(wallet)}</strong>
            </span>
            <PixelButton onClick={() => open('bag')}>
              {studio ? 'Estoque da empresa' : 'Minha mochila'}
            </PixelButton>
          </div>
          {sharedSpending && <p>Seu sócio precisa aprovar cada compra da empresa.</p>}
          {panel.id && (
            <PanelButtons>
              <PixelButton onClick={() => open('shop')}>Ver todos os móveis</PixelButton>
            </PanelButtons>
          )}
          <div className="sv-furniture-list">
            {economy.items
              .filter(([kind]) => !panel.id || panel.id === kind)
              .map(([kind, name, price, w, h]) => (
                <article className="sv-card sv-inline-card" key={kind}>
                  <FurnitureImage kind={kind} />
                  <div>
                    <h3>{name}</h3>
                    <p>
                      {w} × {h} · {money(price)}
                    </p>
                    <small>
                      {price <= wallet ? `Saldo após compra: ${money(wallet - price)}` : 'Saldo insuficiente'}
                    </small>
                  </div>
                  <PixelButton
                    variant="primary"
                    onClick={() => void act({ type: 'buy', kind })}
                    disabled={busy || price > wallet}
                  >
                    {sharedSpending ? 'Propor' : 'Comprar'}
                  </PixelButton>
                </article>
              ))}
          </div>
        </>
      ) : (
        <p>Abra a loja a partir do espaço que você administra.</p>
      )}
    </Panel>
  );
}

function displaced(place: Place, w: number, h: number) {
  const expanded: Place = {
    ...place,
    w,
    h,
    tier: place.tier + 1,
    items: place.items.filter((item) => item.x === null),
  };
  let count = 0;
  for (const item of place.items) {
    if (item.x === null) continue;
    const moved = expandedItem(item, place, w, h);
    if (invalid(expanded, moved)) count++;
    else expanded.items.push(moved);
  }
  return count;
}

function Footprint({ w, h, prior }: { w: number; h: number; prior?: Place }) {
  const slots = Array.from({ length: w * h }, (_, i) => ({
    key: (i % w) + '-' + Math.floor(i / w),
    added: prior && (i % w < w - prior.w || Math.floor(i / w) >= prior.h),
  }));
  return (
    <span
      className="sv-room-diagram"
      aria-hidden="true"
      style={{ gridTemplateColumns: 'repeat(' + w + ', 1fr)' }}
    >
      {slots.map((slot) => (
        <i className={slot.added ? 'addition' : ''} key={slot.key} />
      ))}
    </span>
  );
}

export function ExpansionPanel(props: RoomPanelProps) {
  const { state, close, busy, act } = props;
  const { place, company, me, editable } = state;
  const studio = place.kind === 'studio';
  const tier = studio ? economy.studio[place.tier] : economy.home[place.tier];
  const wallet = roomWallet(props);
  const reputation = company?.rep ?? 0;
  const requiredRep = tier && 'rep' in tier ? tier.rep : 0;
  const requiredXp = tier && 'xp' in tier ? tier.xp : 0;
  const eligible = tier && wallet >= tier.cost && (studio ? reputation >= requiredRep : me.xp >= requiredXp);
  const shared = studio && (company?.members.length ?? 0) > 1;
  const points = studio ? reputation : me.xp,
    goal = studio ? requiredRep : requiredXp;
  const moved = tier ? displaced(place, tier.size[0], tier.size[1]) : 0;
  const missing = tier
    ? [
        wallet < tier.cost ? money(tier.cost - wallet) : '',
        points < goal ? goal - points + (studio ? ' de reputação' : ' XP') : '',
      ]
        .filter(Boolean)
        .join(' e ')
    : '';
  return (
    <Panel title="Ampliar espaço" icon="hammer" onClose={close}>
      {editable && place.kind !== 'lobby' ? (
        tier ? (
          <>
            <div className="sv-expansion">
              <div>
                <strong className="sv-room-stat-name">
                  {(studio ? economy.studio : economy.home)[place.tier - 1]?.name}
                </strong>
                <Footprint w={place.w} h={place.h} />
                <span>
                  {place.w} × {place.h}
                </span>
              </div>
              <span aria-hidden="true">→</span>
              <div>
                <strong className="sv-room-stat-name">{tier.name}</strong>
                <Footprint w={tier.size[0]} h={tier.size[1]} prior={place} />
                <span>
                  {tier.size[0]} × {tier.size[1]}
                </span>
              </div>
            </div>
            <p className="sv-room-stats">
              +{tier.size[0] * tier.size[1] - place.w * place.h} espaços em verde · {money(tier.cost)}
            </p>
            <div className="sv-room-progress">
              <label>
                {studio ? 'Caixa da empresa' : 'Minha carteira'}
                <strong>
                  {money(wallet)} / {money(tier.cost)}
                </strong>
                <progress value={Math.min(wallet, tier.cost)} max={tier.cost} />
              </label>
              <label>
                {studio ? 'Reputação' : 'Experiência'}
                <strong>
                  {number.format(points)} / {number.format(goal)}
                  {studio ? '' : ' XP'}
                </strong>
                <progress value={Math.min(points, goal)} max={goal} />
              </label>
            </div>
            <p>
              {eligible
                ? 'Depois da ampliação ficam ' + money(wallet - tier.cost) + '.'
                : 'Ainda faltam ' + missing + '.'}
            </p>
            {moved > 0 && (
              <p>
                {moved === 1 ? 'Uma peça volta' : moved + ' peças voltam'} para{' '}
                {studio ? 'o estoque' : 'a mochila'} para liberar a passagem.
              </p>
            )}
            {shared && <p>A outra pessoa precisa aprovar a proposta antes do débito.</p>}
            <PanelButtons>
              <PixelButton
                variant="primary"
                disabled={busy || !eligible}
                onClick={async () => {
                  if (await act({ type: 'expand' })) close();
                }}
              >
                {shared ? 'Propor expansão' : 'Confirmar expansão'}
              </PixelButton>
            </PanelButtons>
          </>
        ) : (
          <p>Você chegou ao maior espaço disponível.</p>
        )
      ) : (
        <p>Abra a expansão a partir do espaço que você administra.</p>
      )}
    </Panel>
  );
}
