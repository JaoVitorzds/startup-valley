import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import type { Look, Person } from '../../../packages/shared/index';
import { portrait } from '../../../assets/src/avatar';

export const number = new Intl.NumberFormat('pt-BR');
const compact = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });
export const money = (value: number) => `${number.format(value)} VC`;
export const compactMoney = (value: number) => `${(value >= 1_000_000 ? compact : number).format(value)} VC`;

export type IconName =
  'coin' | 'star' | 'chat' | 'bag' | 'hammer' | 'lift' | 'cup' | 'rocket' | 'leaf' | 'cat' | 'gear';
export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <img className="sv-icon" src={`/art/${name}.png`} alt="" width={size} height={size} draggable={false} />
  );
}

const portraits = new Map<string, string>();
export function Portrait({ look, big = false }: { look: Look; big?: boolean }) {
  const key = [look.skin, look.hair, look.color, look.top, look.pants, look.accessory].join(',');
  const src = useMemo(() => {
    const cached = portraits.get(key);
    if (cached) return cached;
    const data = portrait(look).toDataURL();
    if (portraits.size >= 64) portraits.clear();
    portraits.set(key, data);
    return data;
  }, [key, look]);
  return (
    <img
      className={`sv-portrait${big ? ' sv-portrait-big' : ''}`}
      alt=""
      src={src}
      width={big ? 96 : 48}
      height={big ? 96 : 48}
      draggable={false}
    />
  );
}

export function PixelButton({
  children,
  onClick,
  variant,
  disabled,
  type = 'button',
  title,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'quiet' | 'danger';
  disabled?: boolean;
  type?: 'button' | 'submit';
  title?: string;
}) {
  return (
    <button
      type={type}
      className={`sv-button sv-frame${variant ? ` sv-button-${variant}` : ''}`}
      onClick={onClick}
      disabled={disabled}
      title={title}
    >
      <span>{children}</span>
    </button>
  );
}

export function Panel({
  title,
  icon,
  children,
  onClose,
  compact = false,
}: {
  title: string;
  icon?: IconName;
  children: ReactNode;
  onClose: () => void;
  compact?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: Move focus on panel changes even when React reuses the section.
  useEffect(() => {
    const previous = document.activeElement;
    const el = ref.current;
    const before = el?.querySelector<HTMLElement>('[data-initial-focus]') ?? el;
    before?.focus({ preventScroll: true });
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected && !previous.closest('.sv-panel'))
        previous.focus({ preventScroll: true });
    };
  }, [title]);

  return (
    <section
      ref={ref}
      tabIndex={-1}
      className={`sv-frame sv-panel${compact ? ' sv-panel-compact' : ''}`}
      role="dialog"
      aria-labelledby="sv-panel-title"
      onKeyDown={(ev) => {
        if (ev.key !== 'Tab') return;
        const controls = Array.from(
          ref.current?.querySelectorAll<HTMLElement>(
            'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]',
          ) ?? [],
        );
        if (controls.length === 0) {
          ev.preventDefault();
          return;
        }
        const first = controls[0];
        const last = controls.at(-1);
        if (ev.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) {
          ev.preventDefault();
          last?.focus();
        } else if (!ev.shiftKey && document.activeElement === last) {
          ev.preventDefault();
          first.focus();
        }
      }}
    >
      <header className="sv-panel-head">
        <h2 id="sv-panel-title">
          {icon && <Icon name={icon} />}
          {title}
        </h2>
        <button type="button" aria-label="Fechar painel" className="sv-close" onClick={onClose}>
          ×
        </button>
      </header>
      <div className="sv-panel-scroll">{children}</div>
    </section>
  );
}

export function PanelButtons({ children }: { children: ReactNode }) {
  return <div className="sv-panel-buttons">{children}</div>;
}

export function AuthForm({
  link,
  submit,
  working,
}: {
  link?: boolean;
  submit: (login: string, password: string) => void;
  working: boolean;
}) {
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    submit(String(data.get('login') ?? '').trim(), String(data.get('password') ?? ''));
  }
  return (
    <form className="sv-form" onSubmit={onSubmit}>
      {link && (
        <p>
          Escolha suas credenciais para manter seu apê, avatar e progresso quando entrar em outro navegador.
        </p>
      )}
      <label>
        Usuário
        <input
          name="login"
          data-initial-focus
          required
          minLength={3}
          maxLength={32}
          pattern="[A-Za-z0-9._\-]{3,32}"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          title="Use de 3 a 32 letras sem acentos, números, pontos, hífens ou sublinhados."
        />
      </label>
      <label>
        Senha
        <input
          name="password"
          type="password"
          required
          minLength={8}
          maxLength={64}
          autoComplete={link ? 'new-password' : 'current-password'}
        />
      </label>
      <PanelButtons>
        <PixelButton type="submit" variant="primary" disabled={working}>
          {working ? 'Conectando…' : link ? 'Vincular minha conta' : 'Entrar na minha conta'}
        </PixelButton>
      </PanelButtons>
    </form>
  );
}

const options: { key: keyof Look; label: string; choices: string[] }[] = [
  { key: 'skin', label: 'Pele', choices: ['Morena', 'Negra', 'Clara', 'Bronze'] },
  { key: 'hair', label: 'Cabelo', choices: ['Coque', 'Curto', 'Cacheado', 'Solto'] },
  { key: 'color', label: 'Cor do cabelo', choices: ['Ameixa', 'Loiro', 'Rosa', 'Azul'] },
  { key: 'top', label: 'Parte de cima', choices: ['Mostarda', 'Creme', 'Coral', 'Petróleo'] },
  { key: 'pants', label: 'Calça', choices: ['Jeans', 'Musgo', 'Creme', 'Ameixa'] },
  { key: 'accessory', label: 'Acessório', choices: ['Argolas', 'Óculos', 'Fones', 'Sem acessório'] },
];

export function ProfileForm({
  me,
  save,
  working,
}: {
  me: Person;
  save: (name: string, look: Look) => void;
  working: boolean;
}) {
  const [look, setLook] = useState(me.look);
  const [name, setName] = useState(me.name);
  return (
    <form
      className="sv-form"
      onSubmit={(event) => {
        event.preventDefault();
        save(name.trim(), look);
      }}
    >
      <div className="sv-profile-top">
        <div className="sv-profile-preview">
          <Portrait look={look} big />
        </div>
        <label>
          Nome de exibição
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            minLength={2}
            maxLength={18}
            autoComplete="off"
          />
        </label>
      </div>
      <div className="sv-profile-options">
        {options.map(({ key, label, choices }) => (
          <label key={key}>
            {label}
            <select
              value={look[key]}
              onChange={(event) => setLook({ ...look, [key]: Number(event.target.value) })}
            >
              {choices.map((choice, i) => (
                <option key={choice} value={i}>
                  {choice}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <PanelButtons>
        <PixelButton type="submit" variant="primary" disabled={working || name.trim().length < 2}>
          Salvar avatar
        </PixelButton>
      </PanelButtons>
    </form>
  );
}
