/* Foundry's own modifiers for dice, which work on pools as well */
export function minimum(modifier) {
    return foundry.dice.terms.Die.prototype.minimum.call(this, modifier);
}

export function maximum(modifier) {
    return foundry.dice.terms.Die.prototype.maximum.call(this, modifier);
}
