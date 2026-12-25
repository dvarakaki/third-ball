export type Side = 0 | 1;
export const other = (s: Side): Side => (s === 0 ? 1 : 0);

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
