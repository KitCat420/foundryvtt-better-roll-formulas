const ARGUMENT = /⟦([^⟦⟧]*)⟧/g;
const VARIABLE = /@{[-.\w]+}|@[-.\w]+/g;
const BINDING = /(?<!\w)_\w+/;

/**
 * Calculate the arguments of modifiers, such as 4d6kh(@mod + 1).
 * Arguments that refer to a let binding are kept until its value is known.
 * @param {string} formula  The transformed formula
 * @param {object} data     The roll data
 * @returns {string}
 */
export function resolveArguments(formula, data = {}) {
    // Arguments can be nested, the innermost ones are resolved first
    let previous;
    while (formula !== previous) {
        previous = formula;
        formula = formula.replace(ARGUMENT, (match, argument) => {
            const term = decode(argument);
            if (BINDING.test(term.replace(VARIABLE, ""))) return match;

            const roll = new foundry.dice.Roll(term, data);
            if (!roll.isDeterministic) throw new Error(`The argument of a modifier can't contain dice: ${term}`);
            return toModifierNumber(roll.evaluateSync().total);
        });
    }
    return formula;
}

/**
 * Modifiers only support positive integers.
 * @param {number} value
 * @returns {string}
 */
export function toModifierNumber(value) {
    return String(Math.max(0, Math.floor(Number(value) || 0)));
}

function decode(argument) {
    return argument
        .replaceAll("␣", " ")
        .replace(/[\uFF01-\uFF5E]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0xFEE0));
}
