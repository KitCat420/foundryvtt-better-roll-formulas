import {parseExplosion} from "../../util.mjs";

async function _compound({max, op, target}, {recursive = false} = {}) {
    let checked = 0;
    let rolled = 0;

    while (checked < this.results.length) {
        const r = this.results[checked];
        checked++;
        if (!r.active) continue;

        let current = r;
        while(rolled < max && foundry.dice.terms.DiceTerm.compareResult(current.result, op, target)) {
            current.exploded = true;

            current = await this.roll({reroll: true});
            current.active = false;
            current.rerolled = true;
            current.compounding = true;

            r.face ??= r.result;
            r.result += current.result;
            r.compounded = true;

            rolled++;
            // Limit recursion
            if(!recursive) break;
            if (rolled > 1000) throw new Error("Maximum recursion depth for exploding dice roll exceeded");
        }
    }

    return this.results;
}

export async function compound(modifier) {
    const explosion = parseExplosion(modifier, 'xc', this.faces);
    return explosion ? _compound.call(this, explosion) : false;
}

export async function recursiveCompound(modifier) {
    const explosion = parseExplosion(modifier, 'xrc', this.faces);
    return explosion ? _compound.call(this, explosion, {recursive: true}) : false;
}
