/**
 * Create a regular expression to compare
 * @param term
 * @returns {RegExp}
 */
export function compareTerm(term) {
    return new RegExp(`^(?<term>${term})(?<op>[<>]=?|=|)(?<target>\\d+|)$`, 'i');
}

/**
 * Parse a modifier for exploding dice, such as xc, xc6, xc>=5 or xc2>=5.
 * @param {string} modifier
 * @param {string} term     The name of the modifier
 * @param {number} faces    The number of faces, used if there is no target
 * @returns {{max: number, op: string, target: number}|null}
 */
export function parseExplosion(modifier, term, faces) {
    const match = modifier.match(new RegExp(`^${term}(\\d+)?([<>]=?|=)?(\\d+)?$`, 'i'));
    if (!match) return null;
    let [, max, op, target] = match;

    // A number on its own is the target
    if (!op) [max, target] = [undefined, max];
    return {
        max: max === undefined ? Infinity : parseInt(max),
        op: op ?? '=',
        target: target === undefined ? faces : parseInt(target)
    };
}

/* Takes the place of missing variables in ifNull. Star Wars FFG reads words without a digit as a series of dice. */
export const MISSING_VALUE = "_0null";
