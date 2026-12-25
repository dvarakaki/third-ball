import type { BallEvent } from './ball';

export type Side = 0 | 1;
export const other = (s: Side): Side => (s === 0 ? 1 : 0);

export type PointReason = 'net' | 'out' | 'doubleBounce' | 'ownSide' | 'serveFault' | 'ace' | 'winner';
export type Verdict = { type: 'point'; winner: Side; reason: PointReason } | { type: 'let' };

/** Placar ITTF: 11 pontos, 2 de vantagem, troca de saque a cada 2 (a cada 1 em 10-10). */
export class Score {
  points: [number, number] = [0, 0];
  games: [number, number] = [0, 0];
  history: [number, number][] = [];
  winner: Side | null = null;
  private firstServer: Side;

  constructor(readonly bestOf: number, firstServer: Side) {
    this.firstServer = firstServer;
  }
  get server(): Side {
    const n = this.points[0] + this.points[1];
    const turn = n >= 20 ? n % 2 : Math.floor(n / 2) % 2;
    return turn === 0 ? this.firstServer : other(this.firstServer);
  }
  get gamesToWin(): number {
    return Math.floor(this.bestOf / 2) + 1;
  }
  /** Quem está a um ponto de fechar o game. */
  get gamePoint(): Side | null {
    for (const s of [0, 1] as Side[]) {
      if (this.points[s] >= 10 && this.points[s] > this.points[other(s)]) return s;
    }
    return null;
  }
  get matchPoint(): boolean {
    const s = this.gamePoint;
    return s !== null && this.games[s] === this.gamesToWin - 1;
  }
  add(w: Side): 'point' | 'game' | 'match' {
    this.points[w]++;
    if (this.points[w] < 11 || this.points[w] - this.points[other(w)] < 2) return 'point';
    this.games[w]++;
    this.history.push([...this.points]);
    if (this.games[w] >= this.gamesToWin) {
      this.winner = w;
      return 'match';
    }
    this.points = [0, 0];
    this.firstServer = other(this.firstServer);
    return 'game';
  }
}

/** Árbitro de um rali: consome eventos físicos e devolve o veredito. */
export class Referee {
  stage: 'serveOwn' | 'serveOther' | 'flight' | 'bounced' = 'serveOwn';
  hitter: Side;
  hits = 0;
  private net = false;

  constructor(readonly server: Side) {
    this.hitter = server;
  }
  onHit(s: Side): void {
    this.stage = this.hits === 0 ? 'serveOwn' : 'flight';
    this.hitter = s;
    this.hits++;
    this.net = false;
  }
  /** O jogador pode golpear agora? */
  canHit(s: Side): boolean {
    return this.stage === 'bounced' && this.hitter !== s;
  }
  onEvent(e: BallEvent): Verdict | null {
    const lose = (reason: PointReason): Verdict => ({ type: 'point', winner: other(this.hitter), reason });
    const win = (): Verdict => ({
      type: 'point',
      winner: this.hitter,
      reason: this.hits === 1 ? 'ace' : e.type === 'table' ? 'doubleBounce' : 'winner',
    });
    if (e.type === 'net') {
      this.net = true;
      return null;
    }
    if (e.type === 'floor') {
      if (this.stage === 'bounced') return win();
      if (this.stage !== 'flight') return lose('serveFault');
      return lose(this.net ? 'net' : 'out');
    }
    const own = e.side === this.hitter;
    switch (this.stage) {
      case 'serveOwn':
        if (!own) return lose('serveFault');
        this.stage = 'serveOther';
        return null;
      case 'serveOther':
        if (own) return lose('serveFault');
        if (this.net) return { type: 'let' };
        this.stage = 'bounced';
        return null;
      case 'flight':
        if (own) return lose(this.net ? 'net' : 'ownSide');
        this.stage = 'bounced';
        return null;
      case 'bounced':
        return win();
    }
  }
}
