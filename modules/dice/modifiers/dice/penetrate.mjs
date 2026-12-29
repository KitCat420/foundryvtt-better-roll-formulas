import {parseExplosion} from "../../util.mjs";

async function _penetrate({max, op, target}, {recursive = false} = {}) {
    let checked = 0;
    let rolled = 0;
    const initial = this.results.length;

    while (checked < (recursive ? this.results.length : initial)) {
        const r = this.results[checked];
        checked++;
        if (!r.active) continue;

        // Determine whether to re-roll the result
        if (rolled < max && foundry.dice.terms.DiceTerm.compareResult(r.result, op, target)) {
            r.exploded = true;
            await this.roll({reroll: true});
            rolled++;
        }

        // Limit recursion
        if (checked > 1000) throw new Error("Maximum recursion depth for exploding dice roll exceeded");
    }

    for (let i = initial; i < this.results.length; i++) {
        this.results[i].face ??= this.results[i].result;
        this.results[i].result--;
        this.results[i].penetrated = true;
    }

    return this.results;
}

export async function penetrate(modifier) {
    const explosion = parseExplosion(modifier, 'xp', this.faces);
    return explosion ? _penetrate.call(this, explosion) : false;
}

export async function recursivePenetrate(modifier) {
    const explosion = parseExplosion(modifier, 'xrp', this.faces);
    return explosion ? _penetrate.call(this, explosion, {recursive: true}) : false;
}
