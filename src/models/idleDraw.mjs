/** One draw history per battle (or editor simulation), independent of pointer and menu interruptions. */
export class IdleDraw {
  key = '';
  remaining = [];
  recent = [];

  next(options, random = Math.random) {
    if (!options.length) throw new RangeError('No idle lines to draw');
    const key = JSON.stringify(options.map(r => r.text));
    if (key !== this.key || !this.remaining.length) {
      const avoid = this.recent.slice(0, key === this.key ? 1 : 2);
      this.key = key;
      const bag = this.remaining = options.map(r => r.text);
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      // Draw from the end. Keep the order random within the eligible first choices.
      const last = bag.length - 1;
      while (avoid.includes(bag[last])) {
        const i = bag.findIndex(t => !avoid.includes(t));
        if (i >= 0) [bag[last], bag[i]] = [bag[i], bag[last]];
        else avoid.pop();
      }
    }
    const text = this.remaining.pop();
    this.recent = [text, ...this.recent.slice(0, 1)];
    return options.find(r => r.text === text);
  }
}
