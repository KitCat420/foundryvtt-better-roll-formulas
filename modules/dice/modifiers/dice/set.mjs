import {compareTerm} from "../../util.mjs";

export default function set(modifier) {
    const rgx = compareTerm('set\\d+');
    const match = modifier.match(rgx);
    if (!match) return false;
    if(!match.groups.op) match.groups.op = '=';
    if(!match.groups.target) match.groups.target = this.faces;
    let {term, op, target} = match.groups;
    target = parseInt(target);
    const newResult = parseInt(term.match(/\d+/)[0]);

    const currentResults = [...this.results];
    for(let r of currentResults) {
        if(!r.active) continue;
        if(foundry.dice.terms.DiceTerm.compareResult(r.result, op, target)) {
            r.rerolled = true;
            r.active = false;

            const result = {result: newResult, active: true};
            // Dice So Nice can't show a side the die doesn't have
            if (newResult < 1 || newResult > this.faces) result.hidden = true;
            this.results.push(result);
        }
    }

    return this.results;
}