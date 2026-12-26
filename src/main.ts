import './ui/style.css';
import { Sound } from './audio/audio';
import { HumanController } from './input/input';
import { Stage } from './render/stage';
import { ARENAS, TABLES } from './render/venues';
import { ATHLETES, type Athlete } from './athletes';
import { AiController, LEVELS } from './sim/ai';
import { DT } from './sim/constants';
import { Match, type MatchEvent } from './sim/match';
import { REASON, Ui, loadSettings } from './ui/ui';

type State = 'menu' | 'play' | 'pause' | 'end';

class Game {
  private settings = loadSettings();
  private stage = new Stage(document.querySelector<HTMLCanvasElement>('#view')!);
  private sound = new Sound();
  private human: HumanController;
  private ui: Ui;
  private state: State = 'menu';
  /** Só existe depois do primeiro "Jogar". */
  private match!: Match;
  private who!: [Athlete, Athlete];
  private acc = 0;
  private last = 0;
  private slow = 0;
  private humanHits = 0;

  constructor() {
    this.human = new HumanController(this.stage.canvas);
    addEventListener('keydown', (e) => {
      if (e.code !== 'Escape') return;
      if (this.state === 'play') this.setState('pause');
      else if (this.state === 'pause') this.setState('play');
    });
    this.ui = new Ui(document.querySelector<HTMLElement>('#ui')!, this.settings, {
      start: () => this.start(),
      resume: () => this.setState('play'),
      pause: () => this.setState('pause'),
      quit: () => this.toMenu(),
      changed: () => { this.sound.setVolume(this.settings.volume); this.stage.showRing = this.settings.ring; this.dress(); },
      click: () => { this.sound.unlock(); this.sound.ui(); },
    });
    this.sound.volume = this.settings.volume;
    addEventListener('blur', () => { if (this.state === 'play') this.setState('pause'); });
    this.stage.canvas.style.visibility = 'hidden'; // nada desenhado antes da primeira partida
    this.toMenu();
    requestAnimationFrame((t) => { this.last = t; this.frame(t); });
  }

  private get level() { return LEVELS.find((l) => l.id === this.settings.level)!; }
  private get me() { return ATHLETES[this.settings.me]; }
  private get foe() { return ATHLETES[this.settings.foe]; }

  /** Leva a arena e a mesa escolhidas para a quadra. */
  private dress(): void { this.stage.arena = ARENAS[this.settings.arena]; this.stage.table = TABLES[this.settings.table]; }

  private toMenu(): void { this.setState('menu'); }

  private start(): void {
    this.sound.unlock();
    const l = this.level, a = this.me, b = this.foe;
    this.who = [a, b];
    this.match = new Match(
      [this.human, new AiController(l.ai)],
      [{ speed: 4.2, forgiveness: l.forgiveness, lefty: a.lefty, style: a.style }, { speed: l.speed, forgiveness: 1, lefty: b.lefty, style: b.style, pivot: l.ai.pivot }],
      { bestOf: this.settings.bestOf, seed: (Math.random() * 1e9) | 0, firstServer: 0 },
    );
    this.stage.setPlayers(a, b);
    this.stage.showRing = this.settings.ring;
    this.dress();
    this.stage.reset();
    this.stage.canvas.style.visibility = '';
    this.ui.clear();
    this.humanHits = 0;
    this.slow = 0;
    this.refreshScore();
    this.setState('play');
  }

  private setState(s: State): void {
    this.state = s;
    this.human.enabled = s === 'play';
    this.human.reset();
    this.acc = 0;
    this.stage.canvas.style.cursor = s === 'play' ? 'none' : '';
    if (s === 'end') this.ui.end(this.match, this.who);
    else this.ui.show(s === 'play' ? 'hud' : s);
  }

  private refreshScore(): void { this.ui.score(this.match, this.who); }

  private onEvent(e: MatchEvent): void {
    const playing = this.state === 'play';
    switch (e.type) {
      case 'hit':
        this.sound.hit(e.stroke, e.speed, e.pos.x);
        this.stage.hit(e.pos, e.target, e.quality > 0.9, playing && e.side === 0, this.match.ref.hits, e.speed, e.shot === 'smash');
        if (e.shot === 'smash' && playing) this.slow = Math.max(this.slow, 0.1); // peso da pancada
        if (playing && e.side === 0) {
          this.humanHits++;
          this.ui.feedback(e, this.stage.project(e.pos));
        }
        break;
      case 'ball':
        if (e.e.type === 'table') {
          this.sound.table(e.e.speed, e.e.x);
          if (e.e.side === 1) this.stage.clearMark();
        }
        else if (e.e.type === 'net') this.sound.net();
        else this.sound.floor(e.e.speed, e.e.x);
        break;
      case 'whiff':
        this.sound.whoosh();
        if (playing && e.side === 0) this.ui.feedback(null, this.stage.project(this.match.ball.p));
        break;
      case 'let':
        this.ui.message('Let', 'O saque será repetido', 1.4);
        break;
      case 'changeEnds':
      case 'serveReady':
        this.stage.resetBall();
        this.refreshScore();
        break;
      case 'point': {
        const mood = e.result === 'match' ? 1.6 : e.result === 'game' ? 1.2 : Math.min(1, 0.35 + e.rally * 0.06);
        this.stage.celebrate(e.winner, mood);
        this.stage.cheer(Math.min(1, 0.25 + e.rally * 0.05 + (e.result !== 'point' ? 0.6 : 0)));
        this.sound.applause(Math.min(1, 0.25 + e.rally * 0.05 + (e.result !== 'point' ? 0.5 : 0)));
        const good = e.reason === 'winner' || e.reason === 'ace';
        const who = e.winner === 0 && playing ? 'Ponto seu' : `Ponto de ${this.who[e.winner].name}`;
        const title = e.result === 'match' ? 'Fim de jogo' : e.result === 'game' ? 'Game!' : good ? REASON[e.reason] : who;
        this.ui.message(title, `${good && e.result === 'point' ? who : REASON[e.reason]}, rali de ${e.rally}`, 1.8);
        if (e.reason === 'winner' && playing) this.slow = 0.7;
        this.refreshScore();
        break;
      }
      case 'toss':
        break;
    }
  }

  private updateTip(): void {
    const m = this.match;
    let t = '';
    const n = this.humanHits;
    if (m.server === 0 && m.phase === 'ready' && m.phaseTime > 0.4 && n < 8) t = 'Clique para lançar a bola e dê um golpe com o mouse';
    else if (m.phase === 'change') t = 'Troca de lado';
    else if (m.phase !== 'rally') t = '';
    else if (n < 5) t = 'Quando o anel fechar, dê um golpe rápido para cima sobre ele';
    else if (n < 10) t = 'Incline o golpe para os lados para mirar';
    else if (m.players[0].plan?.kind === 'high' && n < 40) t = 'Bola alta! Bata com força para o smash';
    else if (n < 18) t = 'Bola no backhand? Segure o botão do mouse para pivotar';
    else if (n < 24) t = 'Puxe o mouse para baixo antes de subir: o golpe sai mais forte';
    this.ui.tip(t);
  }

  private frame = (now: number): void => {
    requestAnimationFrame(this.frame);
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    this.ui.tick(dt); // o menu também se mexe enquanto a mesa se abre
    if (this.state === 'menu') return; // a tela de escolha cobre a quadra
    const running = this.state !== 'pause';
    this.slow = Math.max(0, this.slow - dt);
    const pace = this.match.phase === 'change' ? 1 : this.level.time;
    // rali longo esquenta: o ritmo sobe até 15%
    const heat = this.state === 'play' && this.match.phase === 'rally' ? 1 + Math.min(0.15, this.match.ref.hits * 0.008) : 1;
    const simDt = running ? dt * pace * heat * (this.slow > 0 ? 0.35 : 1) : 0;

    const h = this.human;
    this.stage.ray(h.pointer.x, h.pointer.y, h.target);
    this.acc += simDt;
    while (this.acc >= DT) {
      this.acc -= DT;
      this.match.step();
    }
    const ev = this.match.events;
    this.match.events = [];
    for (const e of ev) this.onEvent(e);

    if (this.state === 'play') {
      this.updateTip();
      if (this.match.phase === 'done' && this.match.phaseTime > 2.6) this.setState('end');
    }

    this.stage.update(this.match, running ? dt : 0, simDt, this.acc, this.state === 'play' ? h.pointer : null);
  };

  /** Ganchos para teste automatizado (só em desenvolvimento). */
  debug() { return { match: this.match, stage: this.stage, state: this.state, human: this.human }; }
}

const game = new Game();
if (import.meta.env.DEV) Object.assign(window, { __game: game });
