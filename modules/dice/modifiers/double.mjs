import {compareTerm} from "../util.mjs";

export default function double(modifier) {
    const match = modifier.match(compareTerm('ds'));
    if (!match) return false;
    const op = match.groups.op || '=';
    // Pools don't have faces, so they need a target
    const target = parseInt(match.groups.target || this.faces);
    if (isNaN(target)) return false;

    for (let r of this.results) {
        if (!r.active) continue;
        if (foundry.dice.terms.DiceTerm.compareResult(r.result, op, target)) {
            r.count = (r.count ?? r.result) * 2;
        }
    }

    return this.results;
}
