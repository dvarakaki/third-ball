/**
 * Arenas e mesas que o jogador escolhe. As arenas de etapa seguem o que o WTT usa: quadra de oito lados,
 * piso grafite, painéis de LED, palco com portal e uma cor só por evento, que também banha a torcida.
 */
export type ArenaId = 'classica' | 'singapura' | 'jeda' | 'montpellier' | 'hongkong' | 'goa';
export type TableId = 'marinho' | 'preta' | 'azul' | 'rubi' | 'paris';

/** Forma chapada do telão, em metros a partir do centro do palco: `far` fica atrás, mais escura. */
export interface Shape { pts: [number, number][]; far?: boolean; hole?: boolean }

export interface Arena {
  id: ArenaId; name: string; about: string;
  /** Fundo, piso, centro do piso, painéis e painéis do fundo. */
  ink: string; floor: string; lane: string; wall: string; back: string;
  /** Cor da etapa: frisos, painéis acesos e luzes. */
  glow: string;
  /** Torcida, da fileira de trás para a da frente. */
  crowd: string[];
  shade: string;
  /** Só nas arenas de etapa, que têm oito lados e palco: o desenho da cidade no telão. */
  city?: Shape[];
  /** Cores da interface; sem elas ficam as da folha de estilo. */
  ui?: Record<string, string>;
}

export interface TableLook {
  id: TableId; name: string; about: string;
  /** Tampo do lado de lá, do lado de cá e lateral. */
  top: string; near: string; side: string;
  /** Sem cor própria, a fita da rede e a base acendem com a cor da arena. */
  tape?: string; post?: string; led?: string;
  /** Pés em V. Sem eles, a mesa tem base inteiriça iluminada. */
  legs?: string;
  ui?: Record<string, string>;
}

/** Mistura duas cores #rrggbb. */
export function mix(a: string, b: string, t: number): string {
  const n = (s: string, i: number) => parseInt(s.slice(i, i + 2), 16);
  return '#' + [1, 3, 5].map((i) => Math.round(n(a, i) + (n(b, i) - n(a, i)) * t).toString(16).padStart(2, '0')).join('');
}

/* ---- formas do telão */
const box = (x: number, w: number, h: number, far = false): Shape => ({ pts: [[x, 0], [x + w, 0], [x + w, h], [x, h]], far });
const poly = (...pts: [number, number][]): Shape => ({ pts });
const arc = (x: number, y: number, r: number, from = 0, to = 2, hole = false): Shape =>
  ({ pts: Array.from({ length: 25 }, (_, i) => { const a = (from + ((to - from) * i) / 24) * Math.PI; return [x + r * Math.cos(a), y + r * Math.sin(a)]; }), hole });
const row = (x: number, w: number, hs: number[], far = false) => hs.map((h, i) => box(x + i * w, w * 0.86, h, far));
/** Vão em arco. */
const gate = (x: number, w: number, h: number): Shape => ({ pts: [[x - w / 2, 0], [x + w / 2, 0], ...arc(x, h, w / 2, 0, 1).pts], hole: true });
const palm = (x: number, h: number, lean: number): Shape[] => {
  const tx = x + lean, leaf = (dx: number, dy: number) => poly([tx, h], [tx + dx * 0.5, h + dy + 0.2], [tx + dx, h + dy - 0.12], [tx + dx * 0.5, h + dy + 0.05]);
  return [poly([x - 0.07, 0], [x + 0.07, 0], [tx + 0.04, h], [tx - 0.04, h]), leaf(0.8, 0.02), leaf(-0.8, 0.02), leaf(0.6, 0.34), leaf(-0.6, 0.34), leaf(0.62, -0.32), leaf(-0.62, -0.32)];
};

const SINGAPURA = [
  ...row(-6.6, 0.5, [0.7, 1.1, 0.8, 0.6, 1.2, 0.9, 0.7, 1.3, 1, 0.6], true), ...row(1.8, 0.5, [0.9, 1.5, 1.9, 1.3, 0.7, 0.6, 0.8, 0.5, 0.9, 0.6], true),
  // três torres sob um terraço em forma de barco
  ...[-5.2, -4.3, -3.4].map((x) => poly([x, 0], [x + 0.52, 0], [x + 0.4, 1.7], [x + 0.08, 1.7])), poly([-5.5, 1.74], [-2.5, 1.74], [-2.2, 1.98], [-5.35, 1.9]),
  // roda-gigante
  arc(4.7, 1.25, 1.02), arc(4.7, 1.25, 0.9, 0, 2, true), poly([4.7, 1.3], [4.35, 0], [4.45, 0], [4.7, 1.1], [4.95, 0], [5.05, 0]),
];
const JEDA = [
  ...row(-6.6, 0.62, [0.5, 0.8, 0.6, 1, 0.7, 0.5, 0.8], true), ...row(1.9, 0.62, [0.8, 0.5, 0.9, 0.6, 0.7, 1, 0.5], true),
  // jato d'água no mar
  poly([-4.4, 0], [-4.1, 0], [-4.12, 2.1], [-3.7, 1.7], [-4.0, 2.5], [-4.28, 2.62], [-4.36, 2.1]),
  // cúpula entre dois minaretes
  box(3.5, 2, 0.75), arc(4.5, 0.75, 0.72, 0, 1), ...[3.1, 5.6].flatMap((x) => [box(x, 0.24, 1.75), box(x - 0.07, 0.38, 0.1), poly([x - 0.04, 1.75], [x + 0.28, 1.75], [x + 0.12, 2.15])]),
];
const MONTPELLIER = [
  ...row(1.8, 0.7, [0.5, 0.7, 0.6, 0.8, 0.5, 0.7, 0.6], true),
  // aqueduto de duas ordens
  box(-6.6, 4.8, 1.55), ...[0, 1, 2, 3, 4].map((i) => gate(-6.1 + i * 0.95, 0.66, 0.55)),
  ...Array.from({ length: 11 }, (_, i): Shape => ({ pts: [[-6.45 + i * 0.44, 1.1], [-6.19 + i * 0.44, 1.1], [-6.19 + i * 0.44, 1.36], [-6.32 + i * 0.44, 1.46], [-6.45 + i * 0.44, 1.36]], hole: true })),
  // arco do triunfo
  box(3.4, 2.3, 1.7), { pts: [[3.25, 1.7], [5.85, 1.7], [5.85, 1.92], [3.25, 1.92]] } as Shape, gate(4.55, 0.95, 0.85),
];
const HONGKONG = [
  { pts: [[-6.8, 0], [-6.8, 1.2], [-5.2, 1.9], [-3.8, 1.5], [-2.2, 2.1], [0, 1.4], [2.2, 2], [4, 1.5], [5.6, 2.2], [6.8, 1.4], [6.8, 0]], far: true } as Shape,
  ...row(-6.6, 0.46, [0.9, 1.4, 1.1, 1.7, 0.8, 1.3, 2.3, 1.2, 1.6, 0.9]), ...row(1.9, 0.46, [1, 1.5, 0.8, 2.0, 1.2, 0, 0, 1.6, 1, 1.4]),
  // torre de prismas
  poly([4.24, 0], [4.94, 0], [4.94, 1.5], [4.6, 2.5], [4.24, 1.9]), poly([4.52, 2.4], [4.56, 2.4], [4.55, 2.9]), poly([4.64, 2.4], [4.68, 2.4], [4.65, 2.85]),
];
const GOA = [
  { ...arc(-4.2, 0.35, 1.25, 0, 1), far: true } as Shape, { ...arc(4.4, 0.35, 0.95, 0, 1), far: true } as Shape,
  { pts: [[-6.8, 0], [-6.8, 0.35], ...Array.from({ length: 49 }, (_, i): [number, number] => [-6.8 + (i * 13.6) / 48, 0.4 + 0.08 * Math.sin(i * 1.05)]), [6.8, 0]] } as Shape,
  ...palm(-5.7, 1.7, 0.3), ...palm(-2.9, 1.35, -0.25), ...palm(2.9, 1.8, 0.35), ...palm(5.6, 1.4, -0.3),
];

/** Arena de etapa: tudo sai da cor do evento, com o piso sempre grafite para a bola e os atletas saltarem. */
function stop(id: ArenaId, name: string, about: string, glow: string, ink: string, city: Shape[], ui: { floor: string; soft: string }): Arena {
  return {
    id, name, about, glow, ink, city, shade: 'rgb(0 0 0 / .34)',
    floor: mix('#3b3c45', glow, 0.07), lane: mix('#484953', glow, 0.08), wall: mix('#15151b', glow, 0.07), back: mix('#111116', glow, 0.05),
    crowd: [0.1, 0.14, 0.19, 0.25, 0.32, 0.4].map((k) => mix(ink, glow, k)),
    ui: { '--ink': ink, '--ink-2': mix(ink, glow, 0.2), '--line': mix(ink, glow, 0.42), '--floor': ui.floor, '--soft': ui.soft },
  };
}

export const ARENAS: Record<ArenaId, Arena> = {
  classica: {
    id: 'classica', name: 'Clássica', about: 'A quadra verde-mar do Third Ball',
    ink: '#0b2b31', floor: '#1b8a7a', lane: '#1f9886', wall: '#11434a', back: '#0e3a41', glow: '#ff6b4a', shade: 'rgb(11 43 49 / .3)',
    crowd: ['#0c2f35', '#0d333a', '#0e383f', '#0f3d44', '#104249', '#11474e'],
  },
  singapura: stop('singapura', 'Singapura', 'Vermelho de Grand Smash', '#f2263f', '#16080c', SINGAPURA, { floor: '#561420', soft: '#ecc9cd' }),
  jeda: stop('jeda', 'Jidá', 'Verde de Grand Smash', '#1fc46a', '#06150e', JEDA, { floor: '#0f4a2f', soft: '#bfe0cd' }),
  montpellier: stop('montpellier', 'Montpellier', 'Violeta das etapas Champions', '#b53cf5', '#10081a', MONTPELLIER, { floor: '#3f1a63', soft: '#dfcbee' }),
  hongkong: stop('hongkong', 'Hong Kong', 'Dourado das finais do ano', '#ffa21f', '#140d05', HONGKONG, { floor: '#53380f', soft: '#ead7b6' }),
  goa: stop('goa', 'Goa', 'Azul das etapas Star Contender', '#2b7bff', '#070d1a', GOA, { floor: '#14356b', soft: '#c3d3ee' }),
};

const DARK = { '--table': '#25262e', '--table-2': '#454854', '--table-line': '#646776', '--soft-blue': '#cfd0db' };
export const TABLES: Record<TableId, TableLook> = {
  marinho: { id: 'marinho', name: 'Marinho', about: 'A do Third Ball', top: '#1c2f63', near: '#213873', side: '#13214a', tape: '#fbf1dd', post: '#ff6b4a', legs: '#ff6b4a' },
  preta: { id: 'preta', name: 'Preta', about: 'A do circuito: base e rede acendem na cor da arena', top: '#1f2027', near: '#272830', side: '#0d0d11', ui: DARK },
  azul: {
    id: 'azul', name: 'Azul', about: 'O azul tradicional de campeonato', top: '#1259a6', near: '#1766b8', side: '#0c3c74', tape: '#fbf1dd', post: '#14181f', legs: '#20262f',
    ui: { '--table': '#14539a', '--table-2': '#2b70bd', '--table-line': '#6a9fd8', '--soft-blue': '#d3e2f5' },
  },
  rubi: {
    id: 'rubi', name: 'Rubi', about: 'O vermelho do Mundial de Doha, em 2025', top: '#9c2348', near: '#ab2a52', side: '#5d1129', tape: '#fbf1dd', post: '#2a0c16', led: '#ff7d9c',
    ui: { '--table': '#8c2042', '--table-2': '#b03c60', '--table-line': '#cf7590', '--soft-blue': '#f5d5dd' },
  },
  paris: { id: 'paris', name: 'Paris', about: 'Preta de contorno rosa, como a dos Jogos de 2024', top: '#1d1d26', near: '#25252f', side: '#f0589b', tape: '#ff8dbd', post: '#f0589b', led: '#ff6fae', ui: DARK },
};
