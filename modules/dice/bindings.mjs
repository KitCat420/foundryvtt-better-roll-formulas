import {resolveArguments, toModifierNumber} from "./modifierArguments.mjs";

/**
 * Replace all references to a let binding with its value.
 * @param {string} formula
 * @param {string} name     The name of the binding, including the leading underscore
 * @param {*} value
 * @returns {string}
 */
export function bindValue(formula, name, value) {
    const pattern = new RegExp(String.raw`\[[^[\]]*]|ᚖ[^ᚖ]+ᚖ|(?<!\w)${name}(?!\w)`, "g");
    const text = toText(value);
    formula = formula.replace(pattern, (match, offset) => {
        if (match !== name) return match;
        // Operators have been turned into functions, so this can only be the target of a modifier such as cs>=x
        if (/[<>=]/.test(formula[offset - 1])) return toModifierNumber(value);
        return text;
    });
    return resolveArguments(formula);
}

function toText(value) {
    if (typeof value === "object") return `ᚖ${JSON.stringify(value)}ᚖ`;
    const text = String(value);
    // Foundry can't parse the exponential notation
    return typeof value === "number" && text.includes("e") ? value.toFixed(10) : text;
}
