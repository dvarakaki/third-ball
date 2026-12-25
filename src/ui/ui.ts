import { ATHLETES, type Athlete } from '../athletes';
import { LEVELS } from '../sim/ai';

export interface Settings { me: Athlete['id']; foe: Athlete['id']; level: string; bestOf: number; ring: boolean; motion: boolean; volume: number }

const KEY = 'third-ball.settings';
/** Chave de antes da troca de nome: ainda lida, para ninguém perder as configurações. */
const OLD_KEY = 'onze.settings.v3';
const DEFAULTS: Settings = { me: 'hugo', foe: 'wang', level: 'facil', bestOf: 3, ring: true, motion: true, volume: 0.7 };

export function loadSettings(): Settings {
  try {
    const s = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? localStorage.getItem(OLD_KEY) ?? '{}') } as Settings;
    if (!(s.me in ATHLETES)) s.me = 'hugo';
    if (!(s.foe in ATHLETES) || s.foe === s.me) s.foe = s.me === 'wang' ? 'hugo' : 'wang';
    return LEVELS.some((l) => l.id === s.level) ? s : { ...DEFAULTS };
  } catch { return { ...DEFAULTS }; }
}
