import { ATHLETES, type Athlete } from '../athletes';
import { LOGO } from '../logo';
import { portrait } from '../render/portrait';
import { paintVenue } from '../render/preview';
import { ARENAS, type ArenaId, TABLES, type TableId } from '../render/venues';
import { LEVELS } from '../sim/ai';
import type { Match, MatchEvent } from '../sim/match';
import type { Side } from '../sim/rules';
import type { Shot } from '../sim/shots';
import type { Skills } from '../sim/style';
import { Duel } from './duel';
import { ICON } from './icons';
import { SPRING, confetti, count, enter, setMotion, still } from './motion';

export interface Settings { me: Athlete['id']; foe: Athlete['id']; arena: ArenaId; table: TableId; level: string; bestOf: number; ring: boolean; motion: boolean; volume: number }

const KEY = 'third-ball.settings';
/** Chave de antes da troca de nome: ainda lida, para ninguém perder as configurações. */
const OLD_KEY = 'onze.settings.v3';
const DEFAULTS: Settings = { me: 'hugo', foe: 'wang', arena: 'classica', table: 'marinho', level: 'facil', bestOf: 3, ring: true, motion: true, volume: 0.7 };

export function loadSettings(): Settings {
  try {
    const s = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? localStorage.getItem(OLD_KEY) ?? '{}') } as Settings;
    if (!(s.me in ATHLETES)) s.me = 'hugo';
    if (!(s.foe in ATHLETES) || s.foe === s.me) s.foe = s.me === 'wang' ? 'hugo' : 'wang';
    if (!(s.arena in ARENAS)) s.arena = DEFAULTS.arena;
    if (!(s.table in TABLES)) s.table = DEFAULTS.table;
    return LEVELS.some((l) => l.id === s.level) ? s : { ...DEFAULTS };
  } catch { return { ...DEFAULTS }; }
}
const save = (s: Settings) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* modo privado */ } };

export interface UiHandlers { start(): void; resume(): void; pause(): void; quit(): void; changed(): void; click(): void }

const $ = <T extends HTMLElement>(root: ParentNode, sel: string) => root.querySelector<T>(sel)!;

export const REASON: Record<string, string> = {
  net: 'Na rede', out: 'Para fora', doubleBounce: 'Dois quiques', ownSide: 'Quicou no próprio lado',
  serveFault: 'Falta no saque', ace: 'Ace', winner: 'Winner',
};

const SHOT: Partial<Record<Shot, string>> = {
  loop: 'Topspin pesado', smash: 'Smash', flick: 'Flick', chiquita: 'Chiquita', lob: 'Lob', chop: 'Cortada', drop: 'Deixada',
};

/** Variáveis da folha de estilo que a arena e a mesa podem trocar. */
const UI_COLORS = new Set([...Object.values(ARENAS), ...Object.values(TABLES)].flatMap((v) => Object.keys(v.ui ?? {})));

const ATTRS: [string, keyof Skills][] = [['Forehand', 'fh'], ['Backhand', 'bh'], ['Efeito', 'spin'], ['Precisão', 'control'], ['Pernas', 'feet']];
/** Nota em barra: no elenco ninguém fica abaixo de 75, então a barra começa ali e as diferenças aparecem. Cheia só no 99. */
const gauge = (v: number) => Math.min(1, Math.max(0.08, (v - 75) / 24));

const half = (key: 'me' | 'foe', who: string) => `
  <fieldset class="half" data-pick="${key}"><legend class="sr">${who}</legend>
    <div class="stand">
      <div class="card"><p class="ovr"><b></b> <span>Overall</span></p>
      <dl class="attrs">${ATTRS.map(([n], i) => `<div style="--i:${i}"><dt>${n}</dt><dd><i></i><span class="sr"></span></dd></div>`).join('')}</dl></div>
      <div class="hero" aria-hidden="true"></div>
    </div>
    <div class="info" aria-live="polite">
      <p class="role">${who} <span class="cc"></span></p>
      <h2><span></span></h2>
      <p class="plays"><strong></strong> <span></span></p>
    </div>
    <div class="faces">${Object.values(ATHLETES).map((a, i) => `<label style="--i:${i}" title="${a.name}"><input type="radio" name="${key}" value="${a.id}" aria-label="${a.name}, ${a.country}"><span data-face="${a.id}"></span></label>`).join('')}</div>
  </fieldset>`;

const lum = (hex: string) => [1, 3, 5].reduce((t, i, n) => t + [0.2126, 0.7152, 0.0722][n] * (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2, 0);
/** Cor do uniforme que aparece sobre os painéis escuros: a camisa ou, se for escura demais, um detalhe dela. */
const kit = ({ look }: Athlete) => [look.shirt, look.sleeve, ...(look.accent ?? []), look.trim].find((c) => lum(c) > 0.17) ?? look.trim;

const seg = (name: string, legend: string, opts: [string | number, string | number][]) => `
  <fieldset class="seg ${name}"><legend>${legend}</legend><div data-l="${legend}"><i class="pill"></i>${opts.map(([v, l]) => `<label><input type="radio" name="${name}" value="${v}"><span>${l}</span></label>`).join('')}</div></fieldset>`;

/** Lista de arenas ou de mesas: cada opção é uma miniatura desenhada pelo próprio jogo. */
const venues = (key: 'arena' | 'table', legend: string, list: { id: string; name: string }[]) => `
  <fieldset class="venues ${key}s"><legend>${legend}</legend><div>${list.map((v) => `<label><input type="radio" name="${key}" value="${v.id}"><span><canvas data-${key}="${v.id}" aria-hidden="true"></canvas><b>${v.name}</b></span></label>`).join('')}</div></fieldset>`;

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
  private msgTimer = 0;
  private leaveTimer = 0;
  private clock = 0;
  private duel: Duel;
  private shown: Partial<Record<'me' | 'foe', Athlete['id']>> = {};

  constructor(private root: HTMLElement, readonly settings: Settings, h: UiHandlers) {
    setMotion(settings.motion);
    root.innerHTML = `
      <section class="menu" aria-label="Escolha de jogadores">
        <header class="top"><h1>${LOGO}<span class="sr">Third Ball</span></h1><nav aria-label="Ajuda e ajustes">${tools}</nav></header>
        <div class="table">${half('me', 'Você')}<div class="net" aria-hidden="true"></div>${half('foe', 'Adversário')}</div>
        <footer class="bar">
          ${seg('level', 'Dificuldade', LEVELS.map((l) => [l.id, l.label]))}
          ${seg('bestOf', 'Melhor de', [1, 3, 5, 7].map((n) => [n, n]))}
          <button class="place" data-open="place"><canvas aria-hidden="true"></canvas><span><small>Arena e mesa</small><b></b></span></button>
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
      ${dialog('place', 'Arena e mesa', `<div class="view"><canvas aria-hidden="true"></canvas><p aria-live="polite"></p></div>
        ${venues('arena', 'Arena', Object.values(ARENAS))}${venues('table', 'Mesa', Object.values(TABLES))}`)}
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
        if (k === 'arena' || k === 'table') this.venue();
        this.pills();
        this.volume();
        save(settings);
        h.changed();
        if (el.type !== 'range') h.click();
      });
    }
    this.players();
    this.volume();
    this.venue();
    const place = $<HTMLCanvasElement>(root, '.view canvas');
    new ResizeObserver(() => this.venue()).observe(place); // abre com a janela e muda com ela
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
  tick(dt: number): void {
    if (this.menu.hidden) return;
    this.duel.tick(dt);
    if (still() || !$<HTMLDialogElement>(this.root, '[data-dialog=place]').open) return;
    this.clock += dt;
    this.view();
  }

  private view(): void { paintVenue($(this.root, '.view canvas'), 'arena', ARENAS[this.settings.arena], TABLES[this.settings.table], this.clock); }

  /** Arena e mesa escolhidas: miniaturas, textos e as cores do menu, que é a própria mesa vista de cima. */
  private venue(): void {
    const a = ARENAS[this.settings.arena], t = TABLES[this.settings.table], css = document.documentElement.style;
    for (const k of UI_COLORS) css.removeProperty(k);
    for (const [k, v] of Object.entries({ ...a.ui, ...t.ui })) css.setProperty(k, v);
    $(this.root, '.place b').textContent = `${a.name}, ${t.name.toLowerCase()}`;
    $(this.root, '.view p').innerHTML = `<span><b>${a.name}</b> ${a.about}</span><span><b>Mesa ${t.name.toLowerCase()}</b> ${t.about}</span>`;
    paintVenue($(this.root, '.place canvas'), 'arena', a, t);
    this.view();
    for (const cv of this.root.querySelectorAll<HTMLCanvasElement>('canvas[data-arena]')) paintVenue(cv, 'arena', ARENAS[cv.dataset.arena as ArenaId], t);
    for (const cv of this.root.querySelectorAll<HTMLCanvasElement>('canvas[data-table]')) paintVenue(cv, 'table', a, TABLES[cv.dataset.table as TableId]);
  }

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
      $(box, '.ovr b').textContent = String(a.overall);
      $(box, '.plays strong').textContent = `${a.plays}.`;
      $(box, '.plays span').textContent = a.about;
      this.duel.set(k === 'me' ? 0 : 1, a);
      if (swap) {
        enter($(box, 'h2 span'), { translate: '0 105%' }, 340, 60);
        enter($(box, '.ovr b'), { opacity: 0, translate: '0 10px' }, 260, 100);
        enter($(box, '.role .cc'), { opacity: 0 }, 200, 160);
        enter($(box, '.plays'), { opacity: 0, translate: '0 8px' }, 260, 140);
      }
      box.querySelectorAll<HTMLElement>('.attrs dd').forEach((d, i) => {
        const v = a.skills[ATTRS[i][1]];
        $(d, 'i').style.transform = `scaleX(${gauge(v).toFixed(2)})`;
        $(d, 'span').textContent = `${v} de 99`;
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

  score(m: Match, who: [Athlete, Athlete]): void {
    const s = m.score;
    this.hud.querySelectorAll<HTMLElement>('.who').forEach((l, i) => {
      const serves = m.server === i && m.phase !== 'done';
      // a bolinha do saque atravessa de um lado para o outro
      if (serves && !l.classList.contains('serving')) enter($(l, '.serve'), { translate: `${i ? -90 : 90}px 0`, scale: 0.4 }, 380);
      l.classList.toggle('serving', serves);
      l.style.setProperty('--kit', kit(who[i]));
      $(l, '.nm').textContent = who[i].name;
      $(l, '.cc').textContent = who[i].country;
      const pips = $(l, '.pips'), n = s.bestOf > 1 ? s.gamesToWin : 0;
      if (pips.children.length !== n) pips.innerHTML = '<u></u>'.repeat(n);
      [...pips.children].forEach((u, g) => {
        const won = g < s.games[i];
        if (won && !u.classList.contains('won')) enter(u, { scale: '2.2 1.7' }, 480, 0, SPRING);
        u.classList.toggle('won', won);
      });
    });
    this.hud.querySelectorAll<HTMLElement>('.pt').forEach((e, i) => {
      const v = String(s.points[i]), old = e.dataset.v;
      if (old === v) return;
      e.dataset.v = v;
      e.innerHTML = `<span>${v}</span>`;
      if (old === undefined || still()) return;
      // o número gira como num placar de mesa e o lado de quem pontuou acende
      const gone = document.createElement('span'), up = v !== '0';
      gone.textContent = old;
      gone.setAttribute('aria-hidden', 'true');
      e.append(gone);
      gone.animate([{}, { translate: up ? '0 -100%' : '0 100%' }], { duration: 300, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' }).onfinish = () => gone.remove();
      enter(e.firstElementChild!, { translate: up ? '0 100%' : '0 -100%' }, 300, 0, 'cubic-bezier(.6,0,.2,1)');
      if (up) enter(e, { backgroundColor: '#ffc53d' }, 900, 0, 'ease-in');
    });
    const line = `${who[0].name} ${s.points[0]} a ${s.points[1]} ${who[1].name}`;
    $(this.hud, '.bug .sr').textContent = `${line}. Saque de ${who[m.server].name}.`;
    $(this.pauseEl, '.now').textContent = s.bestOf > 1 ? `${line}, ${s.games[0]} a ${s.games[1]} em games` : line;
    const gp = s.winner === null ? s.gamePoint : null, note = $(this.hud, '.note');
    note.textContent = gp === null ? '' : `${s.matchPoint ? 'Match point' : 'Game point'} ${who[gp].country}`;
    if (gp !== null && !note.classList.contains('on')) enter(note, { scale: 1.25 }, 420, 120, SPRING);
    note.classList.toggle('on', gp !== null);
  }

  message(big: string, small = '', secs = 1.7): void {
    const el = $(this.hud, '.msg');
    $(el, 'strong').textContent = big;
    $(el, 'span').textContent = small;
    el.classList.add('on');
    clearTimeout(this.msgTimer);
    this.msgTimer = window.setTimeout(() => el.classList.remove('on'), secs * 1000);
  }

  /** Retorno do golpe, ao lado do ponto de contato. */
  feedback(e: Extract<MatchEvent, { type: 'hit' }> | null, at: { x: number; y: number }): void {
    const el = $(this.hud, '.fb');
    const good = !!e && e.quality > 0.9;
    const word = !e ? 'Passou' : good ? 'Perfeito' : e.quality > 0.75 ? 'Boa' : e.timing < 0 ? 'Cedo' : 'Tarde';
    const name = e && !e.serve ? (SHOT[e.shot] ?? (e.pivot ? 'Pivô' : e.curve ? 'Curva' : '')) : '';
    el.textContent = name ? `${name}! ${word}` : word;
    el.className = 'fb';
    void el.offsetWidth; // reinicia a animação
    el.className = `fb show ${good ? 'good' : !e ? 'bad' : ''}`;
    el.style.left = `${Math.min(innerWidth - 80, Math.max(80, at.x))}px`;
    el.style.top = `${Math.max(130, at.y - 74)}px`;
  }
  clear(): void {
    $(this.hud, '.msg').classList.remove('on');
    $(this.hud, '.fb').className = 'fb';
  }
  tip(t: string): void {
    const el = $(this.hud, '.tip');
    if (el.textContent !== t) el.textContent = t;
    el.classList.toggle('on', !!t);
  }

  end(m: Match, who: [Athlete, Athlete]): void {
    const { score: sc, stats: st } = m, w = sc.winner as Side, km = (v: number) => `${Math.round(v * 3.6)} km/h`;
    const total: [number, number] = [0, 0];
    for (const g of sc.history) { total[0] += g[0]; total[1] += g[1]; }
    const rows: [string, [number, number], (v: number) => string][] = [
      ['Pontos', total, String], ['Winners', st.winners, String], ['Aces', st.aces, String], ['Golpe mais rápido', st.topSpeed, km],
    ];
    const one = sc.bestOf === 1, big = one ? sc.history[0] : sc.games;
    const panel = $(this.endEl, '.panel');
    panel.innerHTML = `
      <h2>${w === 0 ? 'Vitória' : `Vitória de ${who[1].name}`}</h2>
      <div class="duel">${who.map((a, i) => `<div class="${i === w ? 'won' : ''}" style="--from:${i ? 1 : -1}"><span class="mug"></span><b>${a.name}</b></div>`).join('')}
        <p class="big"><span class="${w === 0 ? 'won' : ''}">${big[0]}</span><i></i><span class="${w === 1 ? 'won' : ''}">${big[1]}</span></p></div>
      ${one ? '' : `<ol class="sets" aria-label="Placar de cada game">${sc.history.map(([a, b], i) => `<li style="--i:${i}"><span class="${a > b ? 'won' : ''}">${a}</span><span class="${b > a ? 'won' : ''}">${b}</span></li>`).join('')}</ol>`}
      <dl class="stats">${rows.map(([l, v, f], n) => { const top = Math.max(v[0], v[1], 1e-6); return `<div style="--i:${n}"><dt>${l}</dt>${v.map((q, i) => `<dd class="${q === top ? 'won' : ''}">${f(q)}<i style="--v:${(q / top).toFixed(2)}"></i></dd>`).join('')}</div>`; }).join('')}</dl>
      <p class="longest">Rali mais longo: <b>${st.longestRally} golpes</b></p>
      <div class="acts"><button class="primary" data-act="start">Jogar de novo</button><button data-act="quit">Trocar jogadores</button></div>`;
    panel.querySelectorAll('.mug').forEach((e, i) => e.append(portrait(who[i], 96, 'face', i ? -1 : 1)));
    this.show('end');
    panel.querySelectorAll('.big span').forEach((e, i) => count(e, big[i], (v) => String(Math.round(v)), 260, 500));
    panel.querySelectorAll('.stats > div').forEach((row, n) => row.querySelectorAll('dd').forEach((d, i) => count(d, rows[n][1][i], (v) => rows[n][2](n === 3 ? v : Math.round(v)), 420 + n * 80)));
    if (w === 0) confetti(this.endEl, [kit(who[0]), '#ffc53d', '#ff6b4a', '#fbf1dd', '#8fe4ff']);
  }
}
