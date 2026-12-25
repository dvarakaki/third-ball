import { type Target } from './solver';
import { type Shot } from './shots';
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
