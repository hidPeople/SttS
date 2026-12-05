/** One consecutive burst. Combat effects run immediately; only their presentation is accumulated. */
export class OrgasmPresentation {
  ordinal = 0;
  private amounts = new Map<object, Map<string, { total: number; show: (total: number) => void }>>();
  private shown = new Map<object, Map<unknown, Set<string>>>();

  first(owner: object, key: unknown, source = ''): boolean {
    const seen = this.shown.get(owner) ?? new Map<unknown, Set<string>>();
    const sources = seen.get(key) ?? new Set<string>();
    if (sources.has(source)) return false;
    sources.add(source);
    seen.set(key, sources);
    this.shown.set(owner, seen);
    return true;
  }

  sum(owner: object, key: string, amount: number, show: (total: number) => void): void {
    const amounts = this.amounts.get(owner) ?? new Map();
    const entry = amounts.get(key);
    if (entry) entry.total += amount;
    else amounts.set(key, { total: amount, show });
    this.amounts.set(owner, amounts);
  }

  flush(): void {
    for (const amounts of this.amounts.values()) {
      for (const { total, show } of amounts.values()) show(total);
    }
    this.amounts.clear();
    this.shown.clear();
  }
}
