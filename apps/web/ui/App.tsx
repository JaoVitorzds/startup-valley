import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import '@fontsource/pixelify-sans/600.css';
import '@fontsource/pixelify-sans/700.css';
import '@fontsource/nunito/400.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import {
  economy,
  type Action,
  type Auth,
  type Item,
  type Reply,
  type UIProps,
} from '../../../packages/shared/index';
import {
  AuthForm,
  compactMoney,
  Icon,
  number,
  Panel,
  PanelButtons,
  PixelButton,
  Portrait,
  type IconName,
} from './elements';
import { RoomPanels, type RoomPanel } from './RoomPanels';
import { useServerNow } from './Jobs';
import './game.css';
import './hud.css';
import { Closet } from './Closet';
import { invalid } from '../../../packages/shared/grid';

type MainPanel =
  | 'chat'
  | 'lift'
  | 'bar'
  | 'desk'
  | 'poster'
  | 'profile'
  | 'login'
  | 'settings'
  | 'link'
  | 'logout'
  | 'delete';
type PanelState = { name: MainPanel | RoomPanel; id?: string };
type Notification = { text: string; error: boolean };

const readFlag = (key: string) => localStorage.getItem(`valley-ui:${key}`) === '1';
const writeFlag = (key: string, enabled: boolean) =>
  localStorage.setItem(`valley-ui:${key}`, enabled ? '1' : '0');

let audioContext: AudioContext | undefined;
function feedback(mode: 'click' | 'success') {
  try {
    audioContext ??= new AudioContext();
    const ctx = audioContext;
    void ctx
      .resume()
      .then(() => {
        const oscillator = ctx.createOscillator();
        const gain = ctx.createGain();
        const now = ctx.currentTime;
        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime(mode === 'click' ? 360 : 520, now);
        oscillator.frequency.exponentialRampToValueAtTime(mode === 'click' ? 210 : 785, now + 0.08);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.045, now + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
        oscillator.connect(gain).connect(ctx.destination);
        oscillator.start(now);
        oscillator.stop(now + 0.15);
      })
      .catch(() => {});
  } catch {
    /* Os efeitos sonoros são opcionais. */
  }
}

const toolbar: { name: MainPanel | RoomPanel; label: string; icon: IconName }[] = [
  { name: 'chat', label: 'Falar', icon: 'chat' },
  { name: 'bag', label: 'Mochila', icon: 'bag' },
  { name: 'decorate', label: 'Decorar', icon: 'hammer' },
  { name: 'lift', label: 'Elevador', icon: 'lift' },
];

export function App(props: UIProps) {
  const { state, actors, chats, status, auth, send, use, notice, edit, setEdit, camera, reduce, setReduce } =
    props;
  const [panel, setPanel] = useState<PanelState>();
  const [sound, setSound] = useState(() => readFlag('sound'));
  const [closetError, setClosetError] = useState('');
  const [working, setWorking] = useState(false);
  const inFlight = useRef(false);
  const [toast, setToast] = useState<Notification>();
  const toastTime = useRef(0);
  const [draft, setDraft] = useState('');
  const historyRef = useRef<HTMLDivElement>(null);
  const [tutorial, setTutorial] = useState(() => !readFlag('tutorial'));
  const [plantOfferDismissed, setPlantOfferDismissed] = useState('');
  const [undo, setUndo] = useState<{ before: Item; expectedVersion: number } | undefined>();
  const heading = useRef<HTMLHeadingElement>(null);
  const floor =
    state?.place.kind === 'studio'
      ? (economy.studio[state.place.tier - 1]?.floor ?? 2)
      : state?.place.kind === 'home'
        ? 1
        : 0;
  const people = actors.filter((actor) => !actor.id.startsWith('npc:'));
  const me = state?.me;
  const isTitle = !state;
  const activePanel = panel?.name;
  const canPlay = status === 'online';
  const play = useCallback(
    (mode: 'click' | 'success' = 'click') => {
      if (sound) feedback(mode);
    },
    [sound],
  );

  const notify = useCallback((text: string, error = false) => {
    window.clearTimeout(toastTime.current);
    setToast({ text, error });
    toastTime.current = window.setTimeout(() => setToast(undefined), error ? 7200 : 4400);
  }, []);
  const close = useCallback(() => setPanel(undefined), []);
  const show = useCallback((name: PanelState['name'], id?: string) => setPanel({ name, id }), []);
  const open = (name: PanelState['name'], id?: string) => {
    play();
    if (name === 'profile') setClosetError('');
    show(name, id);
  };
  const act = async (action: Action): Promise<Reply | undefined> => {
    if (inFlight.current) return;
    if (!canPlay) {
      notify('Aguarde a reconexão com o prédio.', true);
      return;
    }
    inFlight.current = true;
    setWorking(true);
    try {
      const result = await send(action);
      if (result.error) {
        notify(result.error, true);
        return;
      }
      if (result.message) notify(result.message);
      play(
        ['buy', 'publish', 'move', 'hire', 'approve', 'expand', 'coffee'].includes(action.type)
          ? 'success'
          : 'click',
      );
      return result;
    } catch (error) {
      notify(error instanceof Error ? error.message : 'A conexão falhou. Tente novamente.', true);
    } finally {
      inFlight.current = false;
      setWorking(false);
    }
  };
  const authenticate = async (mode: Auth, login?: string, password?: string) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setWorking(true);
    play();
    try {
      await auth(mode, login, password);
      close();
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Não foi possível conectar.', true);
    } finally {
      inFlight.current = false;
      setWorking(false);
    }
  };

  async function enter() {
    if (inFlight.current) return;
    setWorking(true);
    try {
      const res = await fetch('/api/me', { cache: 'no-store', signal: AbortSignal.timeout(18000) });
      if (res.status === 401) open('profile');
      else if (res.ok) await authenticate('guest');
      else notify('O prédio está indisponível. Tente novamente em instantes.', true);
    } catch {
      notify('Confira sua conexão e tente novamente.', true);
    } finally {
      setWorking(false);
    }
  }
  async function inCloset(run: () => Promise<void>) {
    if (inFlight.current) return false;
    inFlight.current = true;
    setWorking(true);
    setClosetError('');
    try {
      await run();
      play('success');
      return true;
    } catch (err) {
      setClosetError(err instanceof Error ? err.message : 'Não foi possível salvar.');
      return false;
    } finally {
      inFlight.current = false;
      setWorking(false);
    }
  }

  useEffect(() => () => window.clearTimeout(toastTime.current), []);
  useEffect(() => {
    if (notice) notify(notice.text);
  }, [notice, notify]);
  const handled = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!use || !state || handled.current === use.nonce) return;
    handled.current = use.nonce;
    const id = use.id;
    if (id === 'lift' || id === 'bar' || id === 'desk' || id === 'poster') show(id);
    else if (id === 'board') show('company');
    else if (id.startsWith('person:')) show('person', id.slice(7));
    else {
      const item = state.place.items.find((furniture) => furniture.id === id);
      if (item?.kind === 'mural') show('company');
      else if (item?.kind === 'posto') show('jobs');
      else if (item && state.editable && economy.items.find(([key]) => key === item.kind)?.[5] !== 'seat')
        show('decorate', item.id);
      else if (actors.some((actor) => actor.id === id)) show('person', id);
    }
  }, [use, state, actors, show]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: Reset room-specific input only when entering another room.
  useEffect(() => {
    close();
    setDraft('');
    setUndo(undefined);
  }, [state?.place.id, close]);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.isComposing || event.defaultPrevented || panel?.name === 'profile') return;
      if (event.key === 'Escape') {
        if (panel) {
          event.preventDefault();
          close();
        } else if (edit) {
          event.preventDefault();
          setEdit(undefined);
        }
      }
      if (
        panel ||
        (event.target instanceof HTMLElement &&
          event.target.closest('input, textarea, select, [contenteditable]'))
      )
        return;
      const direction = edit && arrowOffset[event.key];
      if (edit && direction) {
        event.preventDefault();
        setEdit({ ...edit, x: edit.x + direction.x, y: edit.y + direction.y, error: undefined });
      }
      if (event.key !== 'Enter' || !state || panel || edit || event.repeat) return;
      if (
        event.target instanceof HTMLElement &&
        event.target.closest('input, textarea, button, select, a, [contenteditable]')
      )
        return;
      event.preventDefault();
      show('chat');
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [state, panel, edit, close, setEdit, show]);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const offset = () =>
      document.documentElement.style.setProperty(
        '--sv-keyboard',
        `${Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)}px`,
      );
    viewport.addEventListener('resize', offset);
    viewport.addEventListener('scroll', offset);
    offset();
    return () => {
      viewport.removeEventListener('resize', offset);
      viewport.removeEventListener('scroll', offset);
      document.documentElement.style.removeProperty('--sv-keyboard');
    };
  }, []);
  useEffect(() => {
    if (activePanel !== 'chat' || !chats.length) return;
    const history = historyRef.current;
    if (history) history.scrollTop = history.scrollHeight;
  }, [chats.length, activePanel]);

  const dismissTutorial = () => {
    setTutorial(false);
    writeFlag('tutorial', true);
  };
  const toggleSound = () => {
    writeFlag('sound', !sound);
    if (!sound) feedback('click');
    setSound(!sound);
  };
  const beginEdit = (item: Item) => {
    if (!state) return;
    // Start with a clear placement and never use a fractional coordinate from a walking avatar.
    const p = state.place;
    const positions = Array.from({ length: p.w * p.h }, (_, i) => ({ x: i % p.w, y: Math.floor(i / p.w) }));
    const distance = ({ x, y }: { x: number; y: number }) => Math.abs(x - p.w / 2) + Math.abs(y - p.h / 2);
    const spot = positions
      .sort((a, b) => distance(a) - distance(b))
      .find(
        (pt) =>
          !invalid(p, { ...item, ...pt }) &&
          !actors.some((a) => Math.round(a.x) === pt.x && Math.round(a.y) === pt.y),
      );
    setEdit({ item, x: item.x ?? spot?.x ?? 0, y: item.y ?? spot?.y ?? 0, rot: item.rot });
    close();
    setToast(undefined);
  };
  const placeItem = async () => {
    if (!edit) return;
    const result = await act({
      type: 'move',
      id: edit.item.id,
      v: edit.item.v,
      x: edit.x,
      y: edit.y,
      rot: edit.rot,
    });
    if (result) {
      setUndo({ before: edit.item, expectedVersion: edit.item.v + 1 });
      setEdit(undefined);
      if (!result.message) notify('Móvel colocado.');
    }
  };
  const undoMove = async () => {
    if (!undo) return;
    const { before, expectedVersion } = undo;
    const result = await act(
      before.x === null || before.y === null
        ? { type: 'store', id: before.id, v: expectedVersion }
        : { type: 'move', id: before.id, v: expectedVersion, x: before.x, y: before.y, rot: before.rot },
    );
    if (result) {
      setUndo(undefined);
      if (!result.message) notify('Última mudança desfeita.');
    }
  };
  const travel = async (id: string) => {
    const result = await act({ type: 'travel', id });
    if (result) close();
  };
  const submitChat = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    if (await act({ type: 'chat', text })) setDraft('');
  };
  const openToolbar = async (name: PanelState['name']) => {
    if (panel?.name === name) {
      close();
      return;
    }
    if (name === 'lift') {
      close();
      await act({ type: 'walk', target: 'lift' });
    } else open(name);
  };
  const xpScale = me && economy.home[me.tier]?.xp;
  const xpProgress = me?.xp ? (xpScale ? Math.min(me.xp / xpScale, 1) : 1) : 0;
  const contextTask = state?.job ?? state?.company?.job;
  const now = useServerNow(state?.now ?? 0, !!contextTask?.start);
  const station = state?.place.items.find((item) => item.kind === 'posto' && item.x !== null);
  const studio = state?.place.kind === 'studio';
  const studioJob = studio && contextTask;
  const showShortcuts = !panel && !edit && !!state && state.place.kind !== 'lobby';
  const plantOffer =
    !!me?.menu &&
    state?.place.kind === 'home' &&
    state.editable &&
    !state.place.items.some((item) => item.kind === 'planta') &&
    !panel &&
    !edit &&
    plantOfferDismissed !== me.id &&
    !readFlag(`plant:${me.id}`);
  const dismissOffer = () => {
    if (me) {
      setPlantOfferDismissed(me.id);
      writeFlag(`plant:${me.id}`, true);
    }
  };
  const walkTo = (target: string) => {
    close();
    void act({ type: 'walk', target });
  };
  const mutedChats = chats
    .filter((chat) => !me?.muted.includes(chat.id) && !me?.blocked.includes(chat.id))
    .slice(-75);

  return (
    <div className={`sv-ui${reduce ? ' sv-reduced' : ''}${isTitle ? ' sv-title-screen' : ''}`}>
      {isTitle ? (
        <>
          <div className="sv-cover">
            <div className="sv-title-block">
              <h1 ref={heading} aria-label="Startup Valley" className="sv-wordmark">
                <span>Startup</span>
                <span>Valley</span>
              </h1>
              <p>Café, vizinhança e ideias</p>
              <div className="sv-entry">
                <PixelButton
                  variant="primary"
                  disabled={working || status === 'connecting'}
                  onClick={() => void enter()}
                >
                  <Icon name="lift" />
                  {working || status === 'connecting' ? 'Entrando…' : 'Entrar'}
                </PixelButton>
                <button
                  type="button"
                  className="sv-entry-link"
                  onClick={() => open('login')}
                  disabled={working || status === 'connecting'}
                >
                  Já tenho conta
                </button>
              </div>
            </div>
          </div>
          <div className="sv-title-sound">
            <PixelButton onClick={toggleSound}>Som {sound ? 'ligado' : 'desligado'}</PixelButton>
          </div>
        </>
      ) : (
        <>
          <button
            type="button"
            className="sv-frame sv-id"
            onClick={() => open('profile')}
            aria-label={`Editar perfil de ${me?.name}, ${me?.xp} XP`}
          >
            {me && <Portrait look={me.look} />}
            <span className="sv-id-text">
              <strong>{me?.name}</strong>
              <span className="sv-xp">
                <span style={{ width: `${xpProgress * 100}%` }} />
              </span>
              <small>
                {number.format(me?.xp ?? 0)} XP
                {xpScale
                  ? me && me.xp >= xpScale
                    ? ' · Meta ✓'
                    : ' / ' + number.format(xpScale)
                  : ' · Máx.'}
              </small>
            </span>
          </button>
          <div className="sv-pocket">
            <div
              className="sv-frame sv-wallet"
              role="status"
              aria-label={`${number.format(me?.wallet ?? 0)} VC pessoais`}
              title={`${number.format(me?.wallet ?? 0)} VC pessoais`}
            >
              <Icon name="coin" size={28} />
              <strong>{compactMoney(me?.wallet ?? 0)}</strong>
            </div>
            <button
              type="button"
              className="sv-frame sv-gear"
              aria-label="Opções"
              title="Opções"
              onClick={() => open('settings')}
            >
              <Icon name="gear" size={24} />
            </button>
          </div>
          {state.invites.length > 0 && (
            <button type="button" className="sv-frame sv-invitations" onClick={() => open('invites')}>
              <Icon name="chat" size={20} />
              {state.invites.length} {state.invites.length === 1 ? 'convite' : 'convites'}
            </button>
          )}
          {!canPlay && (
            <div className="sv-network sv-frame" role="status">
              {status === 'offline' ? 'Conexão interrompida. Reconectando…' : 'Reconectando ao prédio…'}
            </div>
          )}
          {tutorial && !me?.menu && !contextTask && canPlay && state.place.kind === 'lobby' && !panel && (
            <aside className="sv-guide sv-guide-cafe sv-frame">
              <button
                type="button"
                className="sv-guide-action"
                disabled={working}
                onClick={() => {
                  dismissTutorial();
                  void act({ type: 'walk', target: 'bar' });
                }}
              >
                <Icon name="cup" size={24} />
                Ir à barista
              </button>
              <button
                type="button"
                className="sv-close"
                aria-label="Pular orientação"
                onClick={dismissTutorial}
              >
                ×
              </button>
            </aside>
          )}
          {studioJob && canPlay && !panel && !edit && (
            <button
              type="button"
              className="sv-frame sv-project-summary"
              onClick={() => station && walkTo(station.id)}
              disabled={!station || working}
            >
              <Icon name="rocket" size={26} />
              <strong>{economy.jobs.find((job) => job.id === contextTask.kind)?.name}</strong>
              {contextTask.start > 0 && (
                <progress
                  aria-label="Progresso do projeto"
                  max={Math.max(1, contextTask.end - contextTask.start)}
                  value={Math.min(Math.max(0, now - contextTask.start), contextTask.end - contextTask.start)}
                />
              )}
              {contextTask.kind === 'dupla' && (
                <small title="Contribuições confirmadas">{Object.keys(contextTask.choices).length}/2</small>
              )}
            </button>
          )}
          {showShortcuts && (
            <nav className="sv-shortcuts" aria-label="Destinos nesta sala">
              {station && (
                <PixelButton onClick={() => walkTo(station.id)} disabled={working || !canPlay}>
                  <img src="/art/posto-0.png" alt="" className="sv-pc-icon" />
                  {studio ? 'Posto' : 'Computador'}
                  {!studio && contextTask && now >= contextTask.end && contextTask.start > 0 && (
                    <span className="sv-ready">Pronto</span>
                  )}
                </PixelButton>
              )}
              {studio && (
                <PixelButton onClick={() => walkTo('board')} disabled={working || !canPlay}>
                  <Icon name="bag" size={20} />
                  Mural
                </PixelButton>
              )}
            </nav>
          )}
          {contextTask && state.place.kind === 'lobby' && canPlay && !panel && !edit && (
            <button
              type="button"
              className="sv-frame sv-guide sv-guide-job"
              onClick={() => walkTo('lift')}
              disabled={working}
            >
              <Icon name={contextTask.kind === 'menu' ? 'cup' : 'rocket'} size={24} />
              <span>
                <strong>{economy.jobs.find((job) => job.id === contextTask.kind)?.name}</strong>
                <small>Ir ao elevador</small>
              </span>
            </button>
          )}
          {plantOffer && (
            <aside className="sv-frame sv-plant-offer">
              <PixelButton
                onClick={() => {
                  dismissOffer();
                  open('shop', 'planta');
                }}
              >
                <Icon name="leaf" size={20} />
                Ver planta · 35 VC
              </PixelButton>
              <PixelButton variant="quiet" onClick={dismissOffer}>
                Guardar dinheiro
              </PixelButton>
            </aside>
          )}
          {edit ? (
            <div className="sv-editbar">
              {!edit.error && <p className="sv-frame sv-edit-hint">Toque no piso para mover</p>}
              {edit.error && (
                <p role="status" className="sv-frame sv-editerror">
                  × {edit.error}
                </p>
              )}
              <div className="sv-edit-actions">
                <PixelButton
                  onClick={() => {
                    setEdit({ ...edit, rot: (edit.rot + 1) % 4, error: undefined });
                    play();
                  }}
                >
                  <span className="sv-edit-icon" aria-hidden="true">
                    ↻
                  </span>
                  Girar
                </PixelButton>
                <PixelButton
                  onClick={() => {
                    setEdit(undefined);
                    play();
                  }}
                >
                  <span className="sv-edit-icon sv-edit-cancel" aria-hidden="true">
                    ×
                  </span>
                  Cancelar
                </PixelButton>
                <PixelButton
                  variant="primary"
                  disabled={working || !canPlay || !!edit.error}
                  onClick={() => void placeItem()}
                >
                  <span className="sv-edit-icon" aria-hidden="true">
                    ✓
                  </span>
                  Colocar
                </PixelButton>
              </div>
            </div>
          ) : (
            <nav aria-label="Ações no prédio" className="sv-dock">
              {toolbar.map(({ name, label, icon }) => (
                <button
                  key={name}
                  type="button"
                  className={`sv-frame sv-tool${activePanel === name ? ' sv-active' : ''}`}
                  onClick={() => void openToolbar(name)}
                  aria-label={label}
                  aria-pressed={activePanel === name}
                >
                  <Icon name={icon} size={32} />
                  <span>{label}</span>
                </button>
              ))}
            </nav>
          )}
        </>
      )}
      {panel && activePanel !== 'profile' && (
        <button
          type="button"
          tabIndex={-1}
          className="sv-overlay"
          aria-label="Voltar ao jogo"
          onClick={close}
        />
      )}
      {activePanel === 'login' && (
        <Panel title="Entrar na minha conta" icon="lift" onClose={close}>
          <AuthForm
            submit={(login, password) => void authenticate('login', login, password)}
            working={working}
          />
        </Panel>
      )}
      {state && activePanel === 'chat' && (
        <Panel title="Conversa da sala" icon="chat" onClose={close} compact>
          <div className="sv-chatlog" role="log" aria-label="Histórico da conversa" ref={historyRef}>
            {mutedChats.length === 0 && <p>A conversa começa com um oi.</p>}
            {mutedChats.map((message) => (
              <p key={`${message.at}-${message.id}`}>
                <strong>{message.name}</strong> {message.text}
              </p>
            ))}
          </div>
          <form className="sv-chat-form" onSubmit={submitChat}>
            <label className="sv-hidden" htmlFor="sv-message">
              Mensagem da sala
            </label>
            <input
              id="sv-message"
              data-initial-focus
              autoComplete="off"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Diga oi…"
              maxLength={180}
            />
            <PixelButton type="submit" variant="primary" disabled={!draft.trim() || working || !canPlay}>
              Enviar
            </PixelButton>
          </form>
          <p className="sv-chatcount">{draft.length}/180</p>
          <PixelButton onClick={() => void act({ type: 'wave' })} disabled={working || !canPlay}>
            Acenar
          </PixelButton>
          <PixelButton onClick={() => open('community')}>Pessoas na sala</PixelButton>
        </Panel>
      )}
      {state && activePanel === 'lift' && (
        <Panel title="Elevador" icon="lift" onClose={close}>
          <div className="sv-destinations">
            <Destination
              floor="T"
              name="Salão e café"
              detail={state.place.kind === 'lobby' ? 'Você está aqui' : 'Voltar ao térreo'}
              disabled={working || !canPlay || state.place.kind === 'lobby'}
              onClick={() => void travel('lobby')}
            />
            <Destination
              floor="01"
              name="Meu apartamento"
              detail={
                state.place.kind === 'home' && state.editable
                  ? 'Você está aqui'
                  : 'Seu computador e seus móveis'
              }
              disabled={working || !canPlay || (state.place.kind === 'home' && state.editable)}
              onClick={() => void travel('home')}
            />
            <Destination
              floor={
                state.company
                  ? String(economy.studio[state.company.tier - 1]?.floor ?? 2).padStart(2, '0')
                  : '02'
              }
              name={state.company?.name ?? 'Abrir estúdio'}
              detail={state.company ? 'Projetos da empresa' : 'Comece por conta própria ou com alguém'}
              disabled={working || !canPlay || (state.place.kind === 'studio' && state.editable)}
              onClick={() => (state.company ? void travel('studio') : open('found'))}
            />
          </div>
          <PanelButtons>
            <PixelButton onClick={() => open('directory')}>Visitar</PixelButton>
            <PixelButton onClick={() => open('invites')}>
              Convites{state.invites.length > 0 ? ` (${state.invites.length})` : ''}
            </PixelButton>
          </PanelButtons>
        </Panel>
      )}
      {state && activePanel === 'bar' && (
        <Panel title="Café do térreo" icon="cup" onClose={close}>
          <div className="sv-dialogue">
            <small>Barista · NPC</small>
            <p>
              {me?.menu
                ? 'Ficou uma beleza! O novo cardápio já está no balcão.'
                : state.job?.kind === 'menu'
                  ? 'O computador do seu apê tem tudo o que você precisa. Quando terminar, venho ver como ficou!'
                  : 'Troquei os preços e o cardápio ficou uma bagunça. Me ajuda?'}
            </p>
          </div>
          {me?.menu ? (
            <div className="sv-menu-paper">
              <strong>Cardápio do café</strong>
              <p>{me.menu}</p>
              <span>Café coado · Pão de queijo · Bolo da casa</span>
            </div>
          ) : state.job?.kind === 'menu' ? (
            <PanelButtons>
              <PixelButton
                variant="primary"
                onClick={() => void openToolbar('lift')}
                disabled={working || !canPlay}
              >
                Ir até o elevador
              </PixelButton>
            </PanelButtons>
          ) : (
            <>
              <p className="sv-reward">
                <Icon name="coin" size={20} />
                120 VC <Icon name="star" size={18} />
                20 XP
              </p>
              <PanelButtons>
                <PixelButton
                  variant="primary"
                  onClick={async () => {
                    if (await act({ type: 'take', kind: 'menu' })) {
                      dismissTutorial();
                      close();
                      notify('Serviço aceito. Use o elevador para ir ao seu apê.');
                    }
                  }}
                  disabled={working || !canPlay || !!state.job}
                >
                  Pegar serviço
                </PixelButton>
              </PanelButtons>
              {state.job && <small>Conclua seu serviço ativo para pegar este pedido.</small>}
            </>
          )}
        </Panel>
      )}
      {state && activePanel === 'desk' && (
        <Panel title="Recepção" icon="lift" onClose={close}>
          <div className="sv-dialogue">
            <small>Recepcionista · NPC</small>
            <p>
              Bem-vindo ao prédio! O elevador leva ao seu apartamento. Quem abre uma empresa ganha seu próprio
              espaço para trabalhar.
            </p>
          </div>
          <PanelButtons>
            <PixelButton onClick={() => open('directory')}>Ver salas</PixelButton>
            {!state.company && (
              <PixelButton variant="primary" onClick={() => open('found')}>
                Abrir estúdio
              </PixelButton>
            )}
          </PanelButtons>
        </Panel>
      )}
      {state && activePanel === 'poster' && (
        <Panel title="Feito no prédio" icon="rocket" onClose={close}>
          {state.posters.length ? (
            state.posters.map((poster) => (
              <article key={poster.room} className="sv-card sv-inline-card">
                <Icon name="rocket" size={32} />
                <div>
                  <h3>{poster.name}</h3>
                  <p>
                    {
                      ['Aplicativo de senhas do café', 'Organizador de pedidos', 'Painel de atendimento'][
                        poster.variant % 3
                      ]
                    }
                  </p>
                </div>
                <PixelButton onClick={() => void travel(poster.room)} disabled={working || !canPlay}>
                  Visitar estúdio
                </PixelButton>
              </article>
            ))
          ) : (
            <div className="sv-menu-paper">
              <Icon name="rocket" size={36} />
              <strong>Senha do Café</strong>
              <span>Acompanhe a próxima chamada no balcão.</span>
            </div>
          )}
        </Panel>
      )}
      {activePanel === 'profile' && (
        <Closet
          me={me}
          busy={working || (!!me && !canPlay)}
          onClose={close}
          error={closetError}
          save={(name, look, login, password) =>
            inCloset(async () => {
              if (me) {
                const answer = await send({ type: 'profile', text: name, look });
                if (answer.error) throw Error(answer.error);
              } else await auth('guest', login, password, { name, look });
              close();
            })
          }
          buy={(kind) =>
            inCloset(async () => {
              const answer = await send({ type: 'outfit', kind });
              if (answer.error) throw Error(answer.error);
            })
          }
        />
      )}
      {me && activePanel === 'settings' && (
        <Panel title="Opções" onClose={close}>
          <div className="sv-ledger">
            <span>
              {state.place.name} · {floor === 0 ? 'Térreo' : `${floor}º andar`}
            </span>
            <span>
              {people.length} {people.length === 1 ? 'pessoa na sala' : 'pessoas na sala'}
            </span>
          </div>
          <div className="sv-options">
            <label>
              <input type="checkbox" checked={sound} onChange={toggleSound} /> Efeitos sonoros
            </label>
            <label>
              <input type="checkbox" checked={reduce} onChange={(event) => setReduce(event.target.checked)} />{' '}
              Reduzir movimento
            </label>
          </div>
          {state.place.kind === 'lobby' && (
            <PanelButtons>
              <PixelButton onClick={() => camera('out')}>Menos zoom</PixelButton>
              <PixelButton onClick={() => camera('in')}>Mais zoom</PixelButton>
              <PixelButton
                onClick={() => {
                  camera('center');
                  close();
                }}
              >
                Recentrar
              </PixelButton>
            </PanelButtons>
          )}
          <PanelButtons>
            <PixelButton onClick={() => open('profile')}>Guarda-roupa</PixelButton>
            <PixelButton onClick={() => open('community')}>Vizinhança</PixelButton>
            {state.company && <PixelButton onClick={() => open('company')}>Minha empresa</PixelButton>}
          </PanelButtons>
          {!me.linked && (
            <p>
              Você está jogando como visitante. Vincule uma conta para recuperar o progresso em outro
              navegador.
            </p>
          )}
          <PanelButtons>
            {!me.linked && (
              <PixelButton variant="primary" onClick={() => open('link')}>
                Vincular conta
              </PixelButton>
            )}
            <PixelButton onClick={() => open('logout')}>Sair</PixelButton>
            {me.linked && (
              <PixelButton variant="danger" onClick={() => open('delete')}>
                Excluir conta
              </PixelButton>
            )}
          </PanelButtons>
        </Panel>
      )}
      {activePanel === 'link' && (
        <Panel title="Vincular conta" onClose={close}>
          <AuthForm
            link
            submit={(login, password) => void authenticate('link', login, password)}
            working={working || !canPlay}
          />
        </Panel>
      )}
      {activePanel === 'logout' && (
        <Panel title="Sair do prédio?" onClose={close}>
          <p>
            {me?.linked
              ? 'Você pode voltar com sua conta e continuar de onde parou.'
              : 'Você entra como visitante. Sair encerra sua sessão e pode fazer você perder o acesso ao progresso.'}
          </p>
          <PanelButtons>
            {!me?.linked && (
              <PixelButton variant="primary" onClick={() => open('link')}>
                Vincular conta
              </PixelButton>
            )}
            <PixelButton onClick={() => void authenticate('logout')} disabled={working}>
              Sair do jogo
            </PixelButton>
          </PanelButtons>
        </Panel>
      )}
      {activePanel === 'delete' && (
        <Panel title="Excluir minha conta?" onClose={close}>
          <p>
            A exclusão encerra suas sessões e elimina o acesso à sua carteira, seu apê e seu progresso. Seus
            móveis empresariais ficam na empresa.
          </p>
          <PanelButtons>
            <PixelButton onClick={close}>Manter conta</PixelButton>
            <PixelButton variant="danger" onClick={() => void authenticate('delete')} disabled={working}>
              Confirmar exclusão
            </PixelButton>
          </PanelButtons>
        </Panel>
      )}
      {state && panel && (
        <RoomPanels
          panel={panel}
          state={state}
          actors={people}
          act={act}
          close={close}
          open={open}
          busy={working || !canPlay}
          beginEdit={beginEdit}
          undo={undo ? undoMove : undefined}
        />
      )}
      {toast && (
        <div
          className={`sv-toast sv-frame${toast.error ? ' sv-toast-error' : ''}`}
          role={toast.error ? 'alert' : 'status'}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}

const arrowOffset: Record<string, { x: number; y: number }> = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
};

function Destination({
  floor,
  name,
  detail,
  disabled,
  onClick,
}: {
  floor: string;
  name: string;
  detail: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" className="sv-destination" disabled={disabled} onClick={onClick}>
      <span className="sv-floor">{floor}</span>
      <span>
        <strong>{name}</strong>
        <small>{detail}</small>
      </span>
    </button>
  );
}
