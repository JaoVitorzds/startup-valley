import { useLayoutEffect, useRef, useState, useMemo, type KeyboardEvent } from 'react';
import { avatar, still } from '../../../assets/src/avatar';
import { Pixels, cream, ink } from '../../../assets/src/pixels';
import { defaultLook, fields, normalizeLook, wardrobe } from '../../../packages/content/wardrobe';
import type { Look, State } from '../../../packages/shared/index';
import { Icon, money, PixelButton } from './elements';
import './closet.css';

type Field = keyof Look;
type Outfit = Required<Look>;
type Props = {
  me?: State['me'];
  busy: boolean;
  onClose: () => void;
  save: (name: string, look: Look, login?: string, password?: string) => Promise<boolean>;
  buy: (id: string) => Promise<boolean>;
  error?: string;
};
const categories: [Field, string][] = [
  ['hair', 'Cabelo'],
  ['color', 'Cor'],
  ['skin', 'Pele'],
  ['eyes', 'Olhos'],
  ['glasses', 'Óculos'],
  ['top', 'Blusa'],
  ['pants', 'Calça'],
  ['shoes', 'Tênis'],
  ['hat', 'Chapéu'],
  ['accessory', 'Itens'],
];
const keyOf = (key: Field, index: number) => `${key}:${index}`;
const itemOf = (key: Field, index: number) => wardrobe[key].options[index];
const canWear = (key: Field, index: number, owned: string[]) =>
  !itemOf(key, index).price || owned.includes(keyOf(key, index));
function available(key: Field, owned: string[], shop: boolean) {
  return wardrobe[key].options.map((_, i) => i).filter((i) => canWear(key, i, owned) !== shop);
}
function shuffled(owned: string[]) {
  const next = { ...defaultLook };
  for (const key of fields) {
    const choices = available(key, owned, false);
    next[key] = choices[Math.floor(Math.random() * choices.length)];
  }
  return next;
}

// Painted at game resolution. The extended edges let the same scene frame a wide phone preview.
function dressingRoom() {
  const p = new Pixels(348, 116);
  const cx = 174;
  p.rect(0, 0, 348, 116, 'eea475');
  for (let i = 0; i < 348; i += 10) {
    p.rect(i, 0, 3, 91, 'fbb979');
    for (let j = 6; j < 87; j += 16) {
      p.point(i + 6, j, 'ffc684');
      p.rect(i + 5, j + 1, 3, 2, 'ffc684');
      p.point(i + 6, j + 3, 'ffc684');
    }
  }
  p.rect(0, 76, 348, 15, 'ab5548');
  for (let x = 4; x < 348; x += 11) p.rect(x, 78, 9, 11, 'c76b4d');
  p.rect(0, 76, 348, 1, '873544');
  p.rect(0, 90, 348, 2, '763345');
  for (let x = -350; x < 350; x += 14) p.line(cx + x, 92, cx + x * 1.45, 116, 'c17456');
  for (const y of [93, 99, 110]) {
    p.rect(0, y, 348, 1, 'c17456');
    p.rect(0, y + 1, 348, 1, 'ffc080');
  }
  // Arched window, dusk and a distant city.
  for (let x = -40; x <= 40; x++) {
    const y = 37 - Math.round(Math.sqrt(1600 - x * x));
    p.rect(cx + x, y, 1, 84 - y, ink);
    for (let i = y + 2; i < 80; i++) {
      const color =
        ['845180', 'ec9664', 'ffe09b'][i - y - 2] ??
        (i < 18 ? 'c8789b' : i < 33 ? 'eb8694' : i < 49 ? 'ffad83' : 'ffd492');
      if (Math.abs(x) < 37 || i - y < 5) p.point(cx + x, i, color);
    }
  }
  p.oval(cx - 21, 42, 9, 9, 'fff5ae');
  for (const [x, y] of [
    [-26, 29],
    [20, 38],
    [-29, 46],
    [12, 21],
  ]) {
    p.oval(cx + x, y, 7, 1, 'ffd29b');
    p.oval(cx + x + 3, y - 1, 4, 2, 'ffd29b');
  }
  for (let k = 0; k < 9; k++) {
    const x = cx - 35 + k * 8,
      y = 53 + ((k * 23) % 14);
    p.rect(x, y, 8, 78 - y, 'aa6382');
    p.rect(x, y, 3, 78 - y, 'db8181');
    p.rect(x + 1, y - 2, 6, 2, 'aa6382');
    for (let j = y + 3; j < 77; j += 5) p.rect(x + 5, j, 2, 2, 'ffd77a');
  }
  for (const d of [-1, 1]) {
    const x = cx + d * 18;
    p.rect(x - 1, 9, 3, 70, '824047');
    p.rect(x - 1, 9, 1, 70, 'efb16e');
  }
  for (const y of [35, 56, 78]) {
    p.rect(cx - 37, y, 75, 3, '824047');
    p.rect(cx - 37, y, 75, 1, 'ffd082');
  }
  p.rect(cx - 42, 81, 85, 4, '5d2a39');
  p.rect(cx - 42, 81, 85, 2, 'ffd995');
  for (const d of [-1, 1]) {
    // Curtain folds and tiebacks.
    for (let y = 0; y <= 89; y++) {
      const e = 34 - Math.floor((Math.abs(y - 55) / 12) ** 1.65);
      for (let i = e; i < 51; i++) {
        let c = ['185260', '2f8180', '409f8d', '247674', '194a57', '173851'][Math.floor((i - e) * 0.62) % 6];
        if (y === 54 || y === 58) c = '703239';
        else if (y > 54 && y < 58) c = 'ffcd69';
        if (i === e || i === 50 || y === 89) c = ink;
        p.point(cx + i * d, y, c);
      }
    }
    p.line(cx + 33 * d, 55, cx + 30 * d, 64, '915137');
    p.oval(cx + 30 * d, 65, 1, 2, 'ffcd69');
    // Terracotta planters on both sides.
    const a = cx + 48 * d;
    p.oval(a, 97, 12, 3, 'a45b56');
    p.box(a - 7, 80, 15, 17, ink, 2);
    p.rect(a - 6, 82, 13, 13, 'd2633e');
    p.rect(a - 4, 82, 4, 12, 'ff924d');
    p.box(a - 9, 80, 19, 6, ink);
    p.rect(a - 8, 81, 17, 3, 'ffa458');
    for (let n = 0; n < 7; n++) {
      const x = a + (((n * 7) % 21) - 9) * d,
        y = 60 + ((n * 13) % 19);
      p.line(x, y, a, 81, '34433a');
      p.oval(x, y, 5, 3, ink);
      p.oval(x, y - 1, 4, 3, '376840');
      p.oval(x + d, y - 2, 3, 1, '88ad41');
    }
    for (const [x, y] of [
      [25, 20],
      [28, 53],
      [20, 70],
      [12, 11],
    ]) {
      p.rect(cx + d * x, y - 2, 1, 5, cream[5]);
      p.rect(cx + d * x - 1, y, 3, 1, cream[5]);
    }
  }
  p.oval(cx, 100, 39, 10, '843345');
  p.oval(cx, 99, 38, 9, 'c74943');
  p.oval(cx, 99, 34, 8, 'ffbc69');
  p.oval(cx, 99, 32, 7, 'df644d');
  p.oval(cx, 99, 13, 3, '8c3c44');
  return p.canvas();
}
function Fitting({ look, dir }: { look: Outfit; dir: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const scene = useRef<HTMLCanvasElement | null>(null);
  useLayoutEffect(() => {
    const context = ref.current?.getContext('2d');
    if (!context) return;
    scene.current ??= dressingRoom();
    const bg = scene.current;
    const sheet = avatar(look);
    function paint(frame: number) {
      if (!context) return;
      context.drawImage(bg, 0, 0);
      context.drawImage(sheet, 48 * frame, 80 * dir, 48, 80, 150, 26, 48, 80);
    }
    paint(0);
    if (ref.current?.closest('.sv-reduced') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let tick = 0;
    const interval = window.setInterval(() => {
      tick = (tick + 1) % 26;
      if (!document.hidden) paint(tick === 24 ? 3 : tick % 13 > 8 ? 2 : 0);
    }, 125);
    return () => window.clearInterval(interval);
  }, [look, dir]);
  return <canvas width="348" height="116" ref={ref} aria-label="Prévia do personagem" />;
}

// Crop the actual equipment from its native still, isolating details that can be obscured by hats.
const crops: Record<Field, [number, number, number, number]> = {
  hair: [3, 0, 42, 41],
  color: [3, 0, 42, 41],
  skin: [8, 8, 32, 30],
  eyes: [12, 12, 26, 20],
  glasses: [8, 8, 32, 30],
  top: [6, 30, 36, 25],
  pants: [9, 43, 30, 25],
  shoes: [10, 58, 30, 18],
  hat: [3, 0, 42, 38],
  accessory: [0, 4, 48, 54],
};
function Mini({ look, field, index }: { look: Outfit; field: Field; index: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [x, y, w, h] = crops[field];
  useLayoutEffect(() => {
    const target = ref.current?.getContext('2d');
    if (!target) return;
    const next = { ...look, hat: 0, accessory: 3, glasses: 0, [field]: index };
    if (field === 'hat' || field === 'eyes' || field === 'glasses' || field === 'accessory') next.hair = 1;
    target.clearRect(0, 0, w, h);
    target.drawImage(still(next), x, y, w, h, 0, 0, w, h);
  }, [look, field, index, x, y, w, h]);
  return <canvas ref={ref} width={w} height={h} />;
}

// Keep the category pictures stable as the player changes their outfit.
const sample = {
  ...defaultLook,
  hair: 1,
  color: 6,
  top: 2,
  pants: 0,
  shoes: 2,
  glasses: 1,
  hat: 1,
  accessory: 2,
};
function CategoryIcon({ field }: { field: Field }) {
  if (field === 'color') return <span className="cl-dyes" aria-hidden="true" />;
  return <Mini look={sample} field={field} index={sample[field]} />;
}

export function Closet({ me, busy, onClose, save, buy, error }: Props) {
  const root = useRef<HTMLElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const loginInput = useRef<HTMLInputElement>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);
  const [name, setName] = useState(me?.name ?? '');
  const [look, setLook] = useState(() =>
    me ? normalizeLook(me.look) : { ...shuffled([]), hat: 0, glasses: 0, accessory: 3 },
  );
  const [dir, setDir] = useState(0);
  const [field, setField] = useState<Field>('hair');
  const [credentials, setCredentials] = useState(false);
  const [shop, setShop] = useState(false);
  const [preview, setPreview] = useState<number>();
  const [confirm, setConfirm] = useState(false);
  const [localError, setLocalError] = useState('');
  const [ignoredError, setIgnoredError] = useState<string>();
  const [localOwned, setLocalOwned] = useState<string[]>([]);
  const owned = [...(me?.owned ?? []), ...localOwned];
  const options = available(field, owned, shop);
  const selected = shop ? preview : look[field];
  const option = selected === undefined ? undefined : itemOf(field, selected);
  const current = useMemo(
    () => (shop && preview !== undefined ? { ...look, [field]: preview } : look),
    [shop, preview, look, field],
  );
  const price = option?.price ?? 0;
  const message = localError || (ignoredError !== error ? error : '');
  const remaining = (me?.wallet ?? 0) - price;
  const canShop = fields.some((key) => available(key, owned, true).length > 0);
  const resetError = () => {
    setLocalError('');
    setIgnoredError(error);
  };
  const selectCategory = (key: Field, store: boolean) => {
    const choices = available(key, owned, store);
    setField(key);
    setShop(store);
    setPreview(store ? choices[0] : undefined);
    setConfirm(false);
    if (dir > 1) setDir(0);
    resetError();
  };
  const turn = (by: number) => setDir((previous) => (previous + by + 4) % 4);
  const back = () => {
    if (busy) return;
    if (confirm) setConfirm(false);
    else if (credentials) setCredentials(false);
    else {
      onClose();
      return;
    }
    resetError();
  };
  const keyboard = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      back();
    }
    if (event.key !== 'Tab') return;
    const focusable = root.current?.querySelectorAll<HTMLElement>(
      'input:not(:disabled),button:not(:disabled)',
    );
    if (!focusable?.length) return;
    if (
      event.shiftKey &&
      (document.activeElement === focusable[0] || document.activeElement === root.current)
    ) {
      event.preventDefault();
      focusable[focusable.length - 1].focus();
    } else if (!event.shiftKey && document.activeElement === focusable[focusable.length - 1]) {
      event.preventDefault();
      focusable[0].focus();
    }
  };
  useLayoutEffect(() => {
    const previous = document.activeElement;
    const panel = root.current;
    if (previous instanceof HTMLElement && panel?.contains(previous)) return;
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);
  useLayoutEffect(() => {
    if (credentials) loginInput.current?.focus({ preventScroll: true });
    else if (confirm) confirmButton.current?.focus({ preventScroll: true });
    else root.current?.focus({ preventScroll: true });
  }, [credentials, confirm]);
  function checkName() {
    const clean = name.trim().normalize('NFC');
    if (clean.length < 2 || clean.length > 18 || !/^[\p{L}\p{M}\p{N} ._&'’-]+$/u.test(clean)) {
      setLocalError('Escolha um nome de 2 a 18 caracteres, com letras ou números.');
      nameInput.current?.focus();
      return false;
    }
    return true;
  }
  async function finish(login?: string, password?: string) {
    if (busy || shop || !checkName()) return;
    setIgnoredError(undefined);
    setLocalError('');
    if (password && new TextEncoder().encode(password).length > 72) {
      setLocalError('Diminua o tamanho da senha ou use menos caracteres especiais.');
      return;
    }
    const ok = await save(name.trim(), look, login, password);
    if (ok) onClose();
  }
  async function purchase() {
    if (!shop || !confirm || busy || preview === undefined || remaining < 0) return;
    const id = keyOf(field, preview);
    setIgnoredError(undefined);
    setLocalError('');
    if (await buy(id)) {
      setLook({ ...look, [field]: preview });
      setLocalOwned((list) => [...list, id]);
      selectCategory(field, false);
    } else setConfirm(false);
  }
  const help = credentials
    ? 'Criar conta'
    : confirm
      ? 'Confirmar compra'
      : shop
        ? 'Loja de roupas'
        : me
          ? 'Meu guarda-roupa'
          : 'Crie seu personagem';
  return (
    <div className="cl-shade">
      <section
        ref={root}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cl-label"
        className={`cl-window sv-frame${credentials ? ' cl-signup' : ''}`}
        onKeyDown={keyboard}
      >
        <header className="cl-header">
          <h2 id="cl-label">
            <Icon name="star" size={24} />
            {help}
          </h2>
          {me && (
            <span className="cl-balance">
              <Icon name="coin" size={19} />
              {money(me.wallet)}
            </span>
          )}
          <button
            type="button"
            className="sv-close"
            aria-label="Fechar painel"
            disabled={busy}
            onClick={onClose}
          >
            ×
          </button>
        </header>
        <div className="cl-body">
          <div className="cl-left">
            <div className="cl-mirror">
              <Fitting look={current} dir={dir} />
              <button
                type="button"
                className="cl-turn cl-before"
                aria-label="Girar à esquerda"
                onClick={() => turn(-1)}
              >
                <i />
              </button>
              <button
                type="button"
                className="cl-turn cl-after"
                aria-label="Girar à direita"
                onClick={() => turn(1)}
              >
                <i />
              </button>
              {!credentials && !shop && (
                <button
                  type="button"
                  className="cl-shuffle"
                  title="Sortear visual"
                  aria-label="Sortear visual"
                  disabled={busy}
                  onClick={() => {
                    setLook(shuffled(owned));
                    setDir(0);
                    resetError();
                  }}
                >
                  <span aria-hidden="true" />
                </button>
              )}
            </div>
            <label className="cl-name">
              <span>Nome de exibição</span>
              <input
                value={name}
                ref={nameInput}
                onChange={(e) => {
                  setName(e.target.value);
                  resetError();
                }}
                maxLength={18}
                minLength={2}
                placeholder="Seu nome no jogo"
                autoComplete="off"
                required
                disabled={busy || confirm}
              />
            </label>
          </div>
          {credentials ? (
            <form
              id="cl-form"
              className="cl-form"
              onSubmit={(event) => {
                event.preventDefault();
                const data = new FormData(event.currentTarget);
                void finish(String(data.get('login')).trim(), String(data.get('password')));
              }}
            >
              <h3>Guarde seu progresso</h3>
              <p>
                Use estes dados para entrar de outro aparelho com seu personagem, seus móveis e seus créditos.
              </p>
              <label>
                Usuário
                <input
                  ref={loginInput}
                  name="login"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  minLength={3}
                  maxLength={32}
                  pattern="[A-Za-z0-9._\-]{3,32}"
                  onChange={resetError}
                  title="Use de 3 a 32 letras sem acento, números, pontos, traços ou sublinhados."
                />
              </label>
              <small>De 3 a 32 caracteres, sem espaços ou acentos.</small>
              <label>
                Senha
                <input
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={64}
                  required
                  onChange={resetError}
                />
              </label>
              <small>Use ao menos 8 caracteres. Não há recuperação por e-mail.</small>
            </form>
          ) : confirm && option ? (
            <div className="cl-purchase">
              <div className="cl-hero">
                <Mini look={look} field={field} index={preview ?? 0} />
              </div>
              <h3>{option.name}</h3>
              <p>
                A peça vai para o seu guarda-roupa. Depois de comprar, salve o avatar para usar o novo visual.
              </p>
              <dl>
                <div>
                  <dt>Saldo pessoal</dt>
                  <dd>{money(me?.wallet ?? 0)}</dd>
                </div>
                <div>
                  <dt>Preço da peça</dt>
                  <dd>− {money(price)}</dd>
                </div>
                <div>
                  <dt>Após a compra</dt>
                  <dd>{money(remaining)}</dd>
                </div>
              </dl>
            </div>
          ) : (
            <div className="cl-catalog">
              <fieldset className="cl-fields" aria-label="Categorias">
                {categories.map(([key, label]) => (
                  <button
                    type="button"
                    key={key}
                    data-field={key}
                    title={wardrobe[key].label}
                    aria-label={wardrobe[key].label}
                    disabled={busy || !available(key, owned, shop).length}
                    onClick={() => selectCategory(key, shop)}
                    aria-pressed={field === key}
                  >
                    <CategoryIcon field={key} />
                    <span>{label}</span>
                  </button>
                ))}
              </fieldset>
              <div className="cl-caption">
                <h3>{wardrobe[field].label}</h3>
                <span aria-live="polite">{option?.name}</span>
              </div>
              <fieldset
                className={shop ? 'cl-options cl-store' : 'cl-options'}
                key={keyOf(field, Number(shop))}
                aria-label="Peças disponíveis"
              >
                {options.map((index) => {
                  const item = itemOf(field, index);
                  const swatch = field === 'color' || field === 'skin';
                  const title = shop ? `${item.name} · ${money(item.price)}` : item.name;
                  return (
                    <button
                      type="button"
                      key={index}
                      data-style={keyOf(field, index)}
                      title={title}
                      aria-label={title}
                      aria-pressed={selected === index}
                      disabled={busy}
                      onClick={() => {
                        if (shop) setPreview(index);
                        else setLook({ ...look, [field]: index });
                        if (dir > 1) setDir(0);
                        resetError();
                      }}
                    >
                      {swatch ? (
                        <i style={{ background: item.swatch }} />
                      ) : (
                        <Mini look={look} field={field} index={index} />
                      )}
                      {shop ? (
                        <>
                          <span>{item.name}</span>
                          <small>
                            <Icon name="coin" size={14} />
                            {item.price} VC
                          </small>
                        </>
                      ) : swatch || field === 'accessory' || field === 'glasses' ? (
                        <small>{item.name}</small>
                      ) : null}
                    </button>
                  );
                })}
              </fieldset>
            </div>
          )}
        </div>
        {message && (
          <p className="cl-error" role="alert">
            {message}
          </p>
        )}
        <footer className="cl-footer">
          {credentials ? (
            <>
              <PixelButton onClick={back} disabled={busy}>
                Voltar
              </PixelButton>
              <button
                type="submit"
                form="cl-form"
                className="sv-button sv-frame sv-button-primary"
                disabled={busy}
              >
                {busy ? 'Criando…' : 'Criar conta e entrar'}
              </button>
            </>
          ) : confirm ? (
            <>
              <PixelButton onClick={back} disabled={busy}>
                Cancelar
              </PixelButton>
              <button
                ref={confirmButton}
                type="button"
                className="sv-button sv-frame sv-button-primary"
                disabled={busy || remaining < 0}
                onClick={() => void purchase()}
              >
                Confirmar compra
              </button>
            </>
          ) : me ? (
            <>
              {shop ? (
                <PixelButton disabled={busy} onClick={() => selectCategory(field, false)}>
                  Minhas peças
                </PixelButton>
              ) : (
                <PixelButton
                  disabled={busy || !canShop}
                  onClick={() => {
                    const first = available(field, owned, true).length
                      ? field
                      : fields.find((key) => available(key, owned, true).length);
                    if (first) selectCategory(first, true);
                  }}
                >
                  <Icon name="bag" size={22} />
                  Loja
                </PixelButton>
              )}
              {shop ? (
                <PixelButton
                  variant="primary"
                  disabled={busy || preview === undefined || remaining < 0}
                  onClick={() => setConfirm(true)}
                >
                  {remaining < 0 ? `Faltam ${money(-remaining)}` : `Comprar por ${money(price)}`}
                </PixelButton>
              ) : (
                <PixelButton variant="primary" disabled={busy} onClick={() => void finish()}>
                  Salvar avatar
                </PixelButton>
              )}
            </>
          ) : (
            <>
              <PixelButton disabled={busy} onClick={() => void finish()}>
                Jogar como visitante
              </PixelButton>
              <PixelButton
                variant="primary"
                disabled={busy}
                onClick={() => {
                  if (checkName()) {
                    resetError();
                    setCredentials(true);
                  }
                }}
              >
                Criar conta
              </PixelButton>
            </>
          )}
        </footer>
      </section>
    </div>
  );
}
