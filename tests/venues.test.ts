import { describe, expect, it } from 'vitest';
import { ARENAS, TABLES, mix } from '../src/render/venues';

const lum = (hex: string) => [1, 3, 5].reduce((t, i, n) => {
  const v = parseInt(hex.slice(i, i + 2), 16) / 255;
  return t + [0.2126, 0.7152, 0.0722][n] * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
}, 0);
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const PAPER = '#fbf1dd', BALL = '#ffffff';

describe('arenas e mesas', () => {
  it('cada chave é o próprio id', () => {
    for (const [k, v] of [...Object.entries(ARENAS), ...Object.entries(TABLES)]) expect(v.id).toBe(k);
  });

  it('mistura cores', () => {
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(mix('#0b2b31', '#ff6b4a', 0)).toBe('#0b2b31');
  });

  it('a bola branca salta do piso e do tampo', () => {
    for (const a of Object.values(ARENAS)) for (const c of [a.floor, a.lane]) expect(contrast(BALL, c), `${a.id} ${c}`).toBeGreaterThan(3);
    for (const t of Object.values(TABLES)) for (const c of [t.top, t.near]) expect(contrast(BALL, c), `${t.id} ${c}`).toBeGreaterThan(4.5);
  });

  it('os textos do menu continuam legíveis com as cores de cada escolha', () => {
    for (const { id, ui } of Object.values(ARENAS)) if (ui) for (const bg of ['--ink', '--ink-2', '--floor']) {
      expect(contrast(ui['--soft'], ui[bg]), `${id} ${bg}`).toBeGreaterThan(4.5);
    }
    for (const { id, ui } of Object.values(TABLES)) if (ui) {
      expect(contrast(PAPER, ui['--table-2']), id).toBeGreaterThan(4.5);
      expect(contrast(ui['--soft-blue'], ui['--table']), id).toBeGreaterThan(4.5);
    }
  });

  it('o desenho da cidade cabe no telão', () => {
    for (const a of Object.values(ARENAS)) for (const s of a.city ?? []) for (const [x, y] of s.pts) {
      expect(Math.abs(x), a.id).toBeLessThanOrEqual(6.8);
      expect(y, a.id).toBeLessThan(3.3);
    }
  });
});
