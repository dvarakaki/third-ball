import { type BallEvent, type V3 } from './ball';
import { type PointReason, type Side } from './rules';
import { type Target } from './solver';
import { type BallKind, type Shot } from './shots';
import { type Swing3 } from './impact';
import { type Style } from './style';
import { type StrokeType } from './strokes';

/** O que um controlador (humano, IA ou rede) quer fazer neste tick. */
export interface Intent {
  /** Parado, ainda lendo a bola. */
  wait?: boolean;
  /** Golpe por gesto: o corpo se posiciona sozinho, o gesto dá tempo, força, efeito e direção. */
  ray?: Ray;
  /** Com raquete livre: lança a bola no saque. */
  toss?: boolean;
  /** Pedir o pivô: dar a volta na bola e bater de forehand no canto do backhand. */
  pivot?: boolean;
  /** Golpe escolhido pela IA. */
  shot?: Shot;
  hold: StrokeType | null; // golpe sendo preparado; soltar executa
  aim: Target; // coordenadas do mundo
  sideSpin: number; // -1 curva para a esquerda do jogador, +1 para a direita
}
/** Raio do ponteiro no mundo: x(z) = x + ax (z - z0), idem para y. */
export interface Ray { x: number; y: number; z: number; ax: number; ay: number }
export const rayAt = (r: Ray, z: number) => ({ x: r.x + r.ax * (z - r.z), y: r.y + r.ay * (z - r.z) });

/** Estado da raquete livre. */
export interface Racket {
  z: number;
  x: number;
  y: number;
  /** Velocidades recentes (m/s), da mais nova para a mais antiga. */
  trail: { x: number; y: number }[];
  ref: { x: number; y: number };
  /** Tempo desde que o gesto passou do limiar (0 = parado). */
  flick: number;
  /** Quanto o ponteiro andou (m) desde que esta bola (`ball`) começou a vir. */
  path: number;
  ball: number;
  /** 0..1: quanto o jogador puxou para armar antes de bater. */
  load: number;
  /** Gesto para baixo à espera: pode ser backspin ou só a armação do topspin. */
  pend: { x: number; y: number; best: number; at: number } | null;
  missed: number; // id do último plano já resolvido
}
/** Previsão do ponto de contato ideal, refeita a cada evento da bola. */
export interface Plan {
  id: number;
  time: number;
  pos: V3;
  incomingTop: number;
  /** 0..1: bola rápida encurta a janela de tempo do golpe. */
  pressure: number;
  hand: Hand;
  /** Lado natural da bola em relação ao corpo; `mid` aceita os dois. */
  zone: Hand | 'mid';
  /** Forehand no canto do backhand. */
  pivot: boolean;
  kind: BallKind;
}
export type Hand = 'fh' | 'bh';

export interface Swing {
  type: StrokeType;
  shot: Shot;
  curve?: boolean;
  /** Início do gesto e quanto ele já curvou (-1..1, + para +x). */
  from?: { x: number; y: number; best: number };
  bend?: number;
  hand: Hand;
  charge: number;
  start: number;
  contactAt: number;
  pos: V3;
  timing: number; // segundos: negativo = cedo
  quality: number;
  aim: Target;
  sideSpin: number;
  done: boolean;
  serve: boolean;
  /** Movimento da raquete vindo do gesto. */
  motion?: Swing3;
  pivot?: boolean;
}

export interface PlayerState {
  x: number;
  z: number;
  vx: number;
  vz: number;
  hand: Hand;
  hold: StrokeType | null;
  charge: number;
  swing: Swing | null;
  plan: Plan | null;
  racket: Racket | null;
  /** Recuado, defendendo longe da mesa. */
  deep: boolean;
  /** Golpe que o corpo está armando. */
  prep: Shot;
}

export interface PlayerConfig {
  speed: number;
  /** Multiplica as janelas de tempo (1 = profissional). */
  forgiveness: number;
  lefty?: boolean;
  style?: Style;
  /** 0..1: vontade de pivotar (só para a IA). */
  pivot?: number;
}

export type MatchEvent =
  | { type: 'hit'; side: Side; stroke: StrokeType; shot: Shot; curve: boolean; speed: number; rpm: number; timing: number; quality: number; serve: boolean; hand: Hand; pivot: boolean; pos: V3; target: Target }
  | { type: 'ball'; e: BallEvent }
  | { type: 'whiff'; side: Side }
  | { type: 'toss'; side: Side }
  | { type: 'let' }
  | { type: 'point'; winner: Side; reason: PointReason; result: 'point' | 'game' | 'match'; rally: number }
  | { type: 'serveReady'; server: Side };

export type Phase = 'ready' | 'toss' | 'rally' | 'over' | 'done';
