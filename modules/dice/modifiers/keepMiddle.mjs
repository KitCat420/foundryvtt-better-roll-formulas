/* If the dice can't be dropped evenly from both ends, the additional one is dropped from the highest. */
export default function keepMiddle(modifier) {
    const match = modifier.match(/^km([0-9]+)?$/i);
    if (!match) return false;

    const sorted = this.results.filter((r) => r.active).sort((a, b) => a.result - b.result);
    const number = Math.min(parseInt(match[1] ?? 1), sorted.length);
    const start = Math.floor((sorted.length - number) / 2);

    sorted.forEach((r, index) => {
        if (index >= start && index < start + number) return;
        r.discarded = true;
        r.active = false;
    });

    return this.results;
}
