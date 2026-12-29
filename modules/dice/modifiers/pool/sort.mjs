export default function sort(modifier) {
    const match = modifier.match(/^s[ad]?$/i);
    if (!match) return false;

    const direction = modifier.toLowerCase().endsWith('d') ? -1 : 1;
    const order = [...this.results.keys()].sort((a, b) => {
        return direction * (this.results[a].result - this.results[b].result);
    });

    // The dice are displayed in the order of the rolls, so these have to match the results
    this.rolls = order.map((index) => this.rolls[index]);
    this.results = order.map((index) => this.results[index]);

    return this.results;
}
