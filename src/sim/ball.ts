export interface V3 { x: number; y: number; z: number }
export interface Ball { p: V3; v: V3; w: V3 }

export const v3 = (x = 0, y = 0, z = 0): V3 => ({ x, y, z });
export const makeBall = (): Ball => ({ p: v3(), v: v3(), w: v3() });
export const cloneBall = (b: Ball): Ball => ({ p: { ...b.p }, v: { ...b.v }, w: { ...b.w } });
// sqrt direto: Math.hypot é várias vezes mais lento e isto roda milhões de vezes no solver
export const len = (a: V3): number => Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
export const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
