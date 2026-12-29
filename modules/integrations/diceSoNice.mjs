/**
 * Prepare rolls for the 3D dice of Dice So Nice, so that they show the faces that were actually rolled.
 * Compounding and penetrating dice change the result of a die, often to a number it doesn't have. The original face is
 * stored in the result as `face`. Dice So Nice gets a copy, so the roll itself stays the same.
 */
export function onDiceSoNiceRollStart(_messageId, context) {
    const roll = context.dsnRoll ?? context.roll;
    if (!roll?.dice?.some(needsChanges)) return;

    // Has to be a complete roll, as Dice So Nice turns it into JSON for dice that are thrown by hand
    const copy = roll.constructor.fromJSON(JSON.stringify(roll));
    copy.data = roll.data;
    for (const flag of ["ghost", "secret"]) {
        if (roll[flag]) copy[flag] = true;
    }
    copy.dice.filter(needsChanges).forEach(prepareDie);
    context.dsnRoll = copy;
}

function needsChanges(die) {
    return die.results.some((r) => r.face !== undefined || r.additional);
}

function prepareDie(die) {
    // Up to version 5, the dice exceeding this number are thrown one after another
    const number = die.number + die.results.filter((r) => r.additional).length;
    Object.defineProperty(die, "number", {value: number});

    for (const r of die.results) {
        r.result = r.face ?? r.result;
        delete r.face;
        if (r.compounding) {
            // Only dice that aren't seen as rerolled are thrown together with the others
            r.active = true;
            r.rerolled = false;
        }
    }
}
