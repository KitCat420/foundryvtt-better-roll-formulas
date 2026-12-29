import {compareTerm} from "../../util.mjs";

async function _rollTwice(modifier, term, isBetter) {
    const match = modifier.match(compareTerm(term));
    if (!match) return false;
    const {op, target} = match.groups;
    const hasTarget = !!(op || target);

    for (const r of [...this.results]) {
        if (!r.active) continue;
        if (hasTarget && !foundry.dice.terms.DiceTerm.compareResult(r.result, op || '=', parseInt(target || this.faces))) {
            continue;
        }

        const other = await this.roll({reroll: true});
        other.additional = true;
        const dropped = isBetter(other.result, r.result) ? r : other;
        dropped.discarded = true;
        dropped.active = false;
    }

    return this.results;
}

export async function advantage(modifier) {
    return _rollTwice.call(this, modifier, 'adv', (a, b) => a > b);
}

export async function disadvantage(modifier) {
    return _rollTwice.call(this, modifier, 'dis', (a, b) => a < b);
}
