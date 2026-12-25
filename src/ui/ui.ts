import { ATHLETES, type Athlete } from '../athletes';
import { portrait } from '../render/portrait';
import { LEVELS } from '../sim/ai';
import type { Style } from '../sim/style';
import { Duel } from './duel';
import { ICON } from './icons';
import { enter, setMotion, still } from './motion';

export interface Settings { me: Athlete['id']; foe: Athlete['id']; level: string; bestOf: number; ring: boolean; motion: boolean; volume: number }

const KEY = 'third-ball.settings';
/** Chave de antes da troca de nome: ainda lida, para ninguém perder as configurações. */
const OLD_KEY = 'onze.settings.v3';
const DEFAULTS: Settings = { me: 'hugo', foe: 'wang', level: 'facil', bestOf: 3, ring: true, motion: true, volume: 0.7 };

export function loadSettings(): Settings {
  try {
    const s = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? localStorage.getItem(OLD_KEY) ?? '{}') } as Settings;
    if (!(s.me in ATHLETES)) s.me = 'hugo';
    if (!(s.foe in ATHLETES) || s.foe === s.me) s.foe = s.me === 'wang' ? 'hugo' : 'wang';
    return LEVELS.some((l) => l.id === s.level) ? s : { ...DEFAULTS };
  } catch { return { ...DEFAULTS }; }
}
const save = (s: Settings) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* modo privado */ } };

export interface UiHandlers { start(): void; resume(): void; pause(): void; quit(): void; changed(): void; click(): void }

const $ = <T extends HTMLElement>(root: ParentNode, sel: string) => root.querySelector<T>(sel)!;

/** O que o jogador sente ao escolher alguém, de 0 a 1 na faixa que existe no elenco. */
const ATTRS: [string, (s: Style) => number][] = [
  ['Forehand', (s) => s.fh], ['Backhand', (s) => s.bh], ['Efeito', (s) => (s.spin + 1 + (s.curve - 1) * 0.2) / 2],
  ['Precisão', (s) => s.control], ['Pernas', (s) => s.feet],
];
const gauge = (v: number) => Math.min(1, Math.max(0.08, (v - 0.92) / 0.19));

const half = (key: 'me' | 'foe', who: string) => `
  <fieldset class="half" data-pick="${key}"><legend class="sr">${who}</legend>
    <div class="stand">
      <dl class="attrs">${ATTRS.map(([n], i) => `<div style="--i:${i}"><dt>${n}</dt><dd><i></i><span class="sr"></span></dd></div>`).join('')}</dl>
      <div class="hero" aria-hidden="true"></div>
    </div>
    <div class="info" aria-live="polite">
      <p class="role">${who} <span class="cc"></span></p>
      <h2><span></span></h2>
      <p class="plays"><strong></strong> <span></span></p>
    </div>
    <div class="faces">${Object.values(ATHLETES).map((a, i) => `<label style="--i:${i}" title="${a.name}"><input type="radio" name="${key}" value="${a.id}" aria-label="${a.name}, ${a.country}"><span data-face="${a.id}"></span></label>`).join('')}</div>
  </fieldset>`;

const seg = (name: string, legend: string, opts: [string | number, string | number][]) => `
  <fieldset class="seg ${name}"><legend>${legend}</legend><div data-l="${legend}"><i class="pill"></i>${opts.map(([v, l]) => `<label><input type="radio" name="${name}" value="${v}"><span>${l}</span></label>`).join('')}</div></fieldset>`;

const MOVES: [keyof typeof ICON, string, string][] = [
  ['up', 'Para cima', 'Topspin. Na bola curta, flick ou chiquita.'],
  ['down', 'Para baixo', 'Backspin. De leve na bola curta, deixada.'],
  ['load', 'Puxe e suba', 'Arma o golpe, que sai mais forte.'],
  ['arc', 'Em arco', 'A bola faz curva.'],
  ['still', 'Leve ao anel e pare', 'Bloqueio.'],
  ['hold', 'Segure o botão', 'Pivô no lado do backhand.'],
];

const dialog = (id: string, title: string, body: string) => `
  <dialog class="sheet" data-dialog="${id}" aria-labelledby="t-${id}">
    <header><h2 id="t-${id}">${title}</h2><button class="icon" data-act="close" aria-label="Fechar">${ICON.close}</button></header>${body}
  </dialog>`;

const tools = `<button data-open="help">${ICON.help}<span>Como jogar</span></button><button data-open="prefs">${ICON.prefs}<span>Ajustes</span></button>`;

export class Ui {
  private menu: HTMLElement;
  private hud: HTMLElement;
  private pauseEl: HTMLElement;
  private endEl: HTMLElement;
  private leaveTimer = 0;
  private duel: Duel;
  private shown: Partial<Record<'me' | 'foe', Athlete['id']>> = {};

  constructor(private root: HTMLElement, readonly settings: Settings, h: UiHandlers) {
    setMotion(settings.motion);
    root.innerHTML = `
      <section class="menu" aria-label="Escolha de jogadores">
        <header class="top"><h1>Third Ball<i class="dot"></i></h1><nav aria-label="Ajuda e ajustes">${tools}</nav></header>
        <div class="table">${half('me', 'Você')}<div class="net" aria-hidden="true"></div>${half('foe', 'Adversário')}</div>
        <footer class="bar">
          ${seg('level', 'Dificuldade', LEVELS.map((l) => [l.id, l.label]))}
          ${seg('bestOf', 'Melhor de', [1, 3, 5, 7].map((n) => [n, n]))}
          <button class="primary" data-act="start">Jogar<i class="dot"></i></button>
        </footer>
      </section>
      <section class="hud" aria-label="Partida" hidden>
        <div class="bug"><p class="sr" role="status"></p>
          <div class="who" data-p="0"><i class="serve"></i><span class="cc"></span><span class="nm"></span><span class="pips"></span></div>
          <b class="pt"></b><b class="pt"></b>
          <div class="who" data-p="1"><span class="pips"></span><span class="nm"></span><span class="cc"></span><i class="serve"></i></div>
          <div class="note"></div>
        </div>
        <button class="icon pausebtn" data-act="pause" aria-label="Pausar">${ICON.pause}</button>
        <div class="msg" role="status"><strong></strong><span></span></div>
        <div class="fb"></div>
        <div class="tip"></div>
      </section>
      <section class="modal pause" role="dialog" aria-modal="true" aria-label="Pausa" hidden><div class="panel">
        <h2>Pausa</h2><p class="now"></p>
        <button class="primary" data-act="resume">Continuar</button>${tools}
        <button class="quiet" data-act="quit">Sair da partida</button></div></section>
      <section class="modal end" role="dialog" aria-modal="true" aria-label="Resultado" hidden><div class="panel"></div></section>
      ${dialog('help', 'Como jogar', `<p>O jogador vai até a bola sozinho. Quando o anel fechar, dê o golpe com o mouse: a direção do gesto escolhe o golpe, a velocidade dá a força e a inclinação mira.</p>
        <ul class="moves">${MOVES.map(([i, t, d], n) => `<li style="--i:${n}">${ICON[i]}<div><b>${t}</b><span>${d}</span></div></li>`).join('')}</ul>`)}
      ${dialog('prefs', 'Ajustes', `<label class="opt"><span><b>Anel de tempo</b><small>Mostra o instante certo de bater</small></span><input type="checkbox" role="switch" name="ring"></label>
        <label class="opt"><span><b>Animações</b><small>Movimento nos menus e no placar</small></span><input type="checkbox" role="switch" name="motion"></label>
        <label class="opt"><span><b>Volume</b><small class="vol"></small></span><input type="range" name="volume" min="0" max="1" step="0.05"></label>`)}`;
    this.menu = $(root, '.menu'); this.hud = $(root, '.hud'); this.pauseEl = $(root, '.pause'); this.endEl = $(root, '.end');

    this.duel = new Duel($(root, '.table'));

    for (const el of root.querySelectorAll<HTMLElement>('[data-face]')) el.append(portrait(ATHLETES[el.dataset.face as Athlete['id']], 72));
    for (const el of root.querySelectorAll<HTMLInputElement>('input')) {
      const k = el.name as keyof Settings;
      const v = settings[k];
      if (el.type === 'radio') el.checked = el.value === String(v);
      else if (el.type === 'checkbox') el.checked = !!v;
      else el.value = String(v);
      el.addEventListener('input', () => {
        const nv = el.type === 'checkbox' ? el.checked : el.type === 'range' || k === 'bestOf' ? Number(el.value) : el.value;
        // escolher quem já está do outro lado troca os dois de lugar
        if (k === 'me' && nv === settings.foe) settings.foe = settings.me;
        if (k === 'foe' && nv === settings.me) settings.me = settings.foe;
        Object.assign(settings, { [k]: nv });
        setMotion(settings.motion);
        this.players();
        this.pills();
        this.volume();
        save(settings);
        h.changed();
        if (el.type !== 'range') h.click();
      });
    }
    this.players();
    this.volume();
    const sized = new ResizeObserver(() => this.pills());
    root.querySelectorAll('.seg > div').forEach((el) => sized.observe(el));
    root.addEventListener('click', (e) => {
      const t = e.target as HTMLElement, btn = t.closest<HTMLElement>('[data-act], [data-open]');
      if (t instanceof HTMLDialogElement) t.close(); // clique fora do painel
      if (!btn) return;
      if (btn.dataset.open) { h.click(); $<HTMLDialogElement>(root, `[data-dialog=${btn.dataset.open}]`).showModal(); }
      const act = btn.dataset.act;
      if (act === 'close') btn.closest('dialog')!.close();
      if (act === 'start') h.start();
      if (act === 'resume') h.resume();
      if (act === 'pause') h.pause();
      if (act === 'quit') h.quit();
    });
    // com uma janela aberta, Esc só fecha a janela: não chega ao jogo
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.querySelector('dialog[open]')) e.stopImmediatePropagation(); }, true);
  }

  private volume(): void { $(this.root, '.vol').textContent = this.settings.volume ? `${Math.round(this.settings.volume * 100)}%` : 'Sem som'; }

  /** Leva o fundo claro de cada grupo até a opção marcada. */
  private pills(): void {
    for (const el of this.root.querySelectorAll<HTMLElement>('.seg > div')) {
      const on = el.querySelector<HTMLElement>('input:checked')?.closest('label'), pill = $(el, '.pill');
      if (!on?.offsetWidth) continue;
      pill.style.width = `${on.offsetWidth}px`;
      pill.style.translate = `${on.offsetLeft}px 0`;
      pill.classList.add('on');
    }
  }

  /** Um quadro do menu. */
  tick(dt: number): void { if (!this.menu.hidden) this.duel.tick(dt); }

  /** Os dois lados da mesa: atleta, nome, estilo e números. */
  private players(): void {
    for (const k of ['me', 'foe'] as const) {
      const a = ATHLETES[this.settings[k]], box = $(this.menu, `[data-pick=${k}]`);
      $<HTMLInputElement>(box, `input[value=${a.id}]`).checked = true;
      if (this.shown[k] === a.id) continue;
      const swap = !!this.shown[k];
      this.shown[k] = a.id;
      $(box, 'h2 span').textContent = a.name;
      $(box, '.cc').textContent = `${a.country}${a.lefty ? ', canhoto' : a.penhold ? ', caneteiro' : ''}`;
      $(box, '.plays strong').textContent = `${a.plays}.`;
      $(box, '.plays span').textContent = a.about;
      this.duel.set(k === 'me' ? 0 : 1, a);
      if (swap) {
        enter($(box, 'h2 span'), { translate: '0 105%' }, 340, 60);
        enter($(box, '.role .cc'), { opacity: 0 }, 200, 160);
        enter($(box, '.plays'), { opacity: 0, translate: '0 8px' }, 260, 140);
      }
      box.querySelectorAll<HTMLElement>('.attrs dd').forEach((d, i) => {
        const v = gauge(ATTRS[i][1](a.style));
        $(d, 'i').style.transform = `scaleX(${v.toFixed(2)})`;
        $(d, 'span').textContent = `${Math.round(v * 10)} de 10`;
      });
    }
  }

  show(which: 'menu' | 'hud' | 'pause' | 'end'): void {
    // a mesa se abre na rede e mostra a quadra; o jogo já corre por trás
    clearTimeout(this.leaveTimer);
    const leaving = which === 'hud' && !this.menu.hidden && !still();
    if (leaving) this.duel.go();
    this.menu.classList.toggle('leaving', leaving);
    this.menu.inert = leaving;
    if (leaving) this.leaveTimer = window.setTimeout(() => { this.menu.hidden = true; this.menu.classList.remove('leaving'); }, 460);
    else this.menu.hidden = which !== 'menu';
    this.hud.hidden = which === 'menu';
    this.hud.inert = which !== 'hud';
    this.pauseEl.hidden = which !== 'pause';
    this.endEl.hidden = which !== 'end';
    const btn = which === 'menu' ? this.menu : which === 'pause' ? this.pauseEl : which === 'end' ? this.endEl : null;
    if (btn) $<HTMLButtonElement>(btn, '.primary').focus({ preventScroll: true });
    else (document.activeElement as HTMLElement | null)?.blur();
  }

}
