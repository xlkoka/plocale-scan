export const SCRIPT_NAMES = [
  'latin',
  'cyrillic',
  'greek',
  'arabic',
  'hebrew',
  'devanagari',
  'thai',
  'han',
  'hiragana',
  'katakana',
  'hangul',
] as const;

export type ScriptName = (typeof SCRIPT_NAMES)[number];

type ScriptPattern = {
  script: ScriptName;
  pattern: RegExp;
};

const PATTERNS: ScriptPattern[] = [
  { script: 'latin', pattern: /\p{Script=Latin}/u },
  { script: 'cyrillic', pattern: /\p{Script=Cyrillic}/u },
  { script: 'greek', pattern: /\p{Script=Greek}/u },
  { script: 'arabic', pattern: /\p{Script=Arabic}/u },
  { script: 'hebrew', pattern: /\p{Script=Hebrew}/u },
  { script: 'devanagari', pattern: /\p{Script=Devanagari}/u },
  { script: 'thai', pattern: /\p{Script=Thai}/u },
  { script: 'han', pattern: /\p{Script=Han}/u },
  { script: 'hiragana', pattern: /\p{Script=Hiragana}/u },
  { script: 'katakana', pattern: /\p{Script=Katakana}/u },
  { script: 'hangul', pattern: /\p{Script=Hangul}/u },
];

export function scriptOf(char: string): ScriptName | null {
  for (const entry of PATTERNS) {
    if (entry.pattern.test(char)) return entry.script;
  }
  return null;
}

export function scriptCounts(text: string): Map<ScriptName, number> {
  const counts = new Map<ScriptName, number>();
  for (const char of text) {
    const script = scriptOf(char);
    if (script === null) continue;
    counts.set(script, (counts.get(script) ?? 0) + 1);
  }
  return counts;
}

export function scriptRatios(text: string): Map<ScriptName, number> {
  const counts = scriptCounts(text);
  let total = 0;
  for (const count of counts.values()) total += count;
  if (total === 0) return new Map();
  const ratios = new Map<ScriptName, number>();
  for (const [script, count] of counts) ratios.set(script, count / total);
  return ratios;
}

export function isMixed(text: string, minRatio: number): boolean {
  let hits = 0;
  for (const ratio of scriptRatios(text).values()) {
    if (ratio >= minRatio) hits += 1;
    if (hits >= 2) return true;
  }
  return false;
}
