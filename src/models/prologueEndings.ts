export const PROLOGUE_ENDINGS = [
  { label: 'END', id: 'prologueAfterBattle' },
  { label: 'BAD END 1', id: 'prologueDefeat1' },
  { label: 'BAD END 2', id: 'prologueDefeat2' },
];

export function isPrologueEnding(id: string): boolean {
  return PROLOGUE_ENDINGS.some(ending => ending.id === id);
}
