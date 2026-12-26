/** Arenas e mesas que o jogador escolhe. */
export type ArenaId = 'classica';
export type TableId = 'marinho';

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
}

export interface TableLook {
  id: TableId; name: string; about: string;
  /** Tampo do lado de lá, do lado de cá e lateral. */
  top: string; near: string; side: string;
  /** Fita e postes da rede. */
  tape: string; post: string;
  /** Luz da base; sem ela, a cor da arena. */
  led?: string;
  /** Pés em V. Sem eles, a mesa tem base inteiriça iluminada. */
  legs?: string;
}

/** Mistura duas cores #rrggbb. */
export function mix(a: string, b: string, t: number): string {
  const n = (s: string, i: number) => parseInt(s.slice(i, i + 2), 16);
  return '#' + [1, 3, 5].map((i) => Math.round(n(a, i) + (n(b, i) - n(a, i)) * t).toString(16).padStart(2, '0')).join('');
}

export const ARENAS: Record<ArenaId, Arena> = {
  classica: {
    id: 'classica', name: 'Clássica', about: 'A quadra verde-mar do Third Ball',
    ink: '#0b2b31', floor: '#1b8a7a', lane: '#1f9886', wall: '#11434a', back: '#0e3a41', glow: '#ff6b4a', shade: 'rgb(11 43 49 / .3)',
    crowd: ['#0c2f35', '#0d333a', '#0e383f', '#0f3d44', '#104249', '#11474e'],
  },
};

export const TABLES: Record<TableId, TableLook> = {
  marinho: { id: 'marinho', name: 'Marinho', about: 'A do Third Ball', top: '#1c2f63', near: '#213873', side: '#13214a', tape: '#fbf1dd', post: '#ff6b4a', legs: '#ff6b4a' },
};
