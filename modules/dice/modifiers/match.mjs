/* Counts the dice in the largest set of equal results. If there are several, the one with the highest result is used. */
export default function match(modifier) {
    if (!/^match$/i.test(modifier)) return false;

    const sizes = new Map();
    for (const r of this.results) {
        if (r.active) sizes.set(r.result, (sizes.get(r.result) ?? 0) + 1);
    }
    const [largest] = [...sizes].sort(([a, sizeA], [b, sizeB]) => sizeB - sizeA || b - a)[0] ?? [];

    for (const r of this.results) {
        if (!r.active) continue;
        r.success = r.result === largest;
        r.count = +r.success;
    }

    return this.results;
}
