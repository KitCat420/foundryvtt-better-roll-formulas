import {RollGrammar} from "./_module.mjs";
import {resolveArguments} from "./modifierArguments.mjs";
import {MISSING_VALUE} from "./util.mjs";

const formulaCache = new Map();
let isParsing = false;

const NULLABLE_VARIABLE = /\bifNull\(-?(@{[-.\w]+}|@[-.\w]+)(?:\[[^[\]]*])?, /g;
const BRACED_VARIABLE_OR_FLAVOR = /\[[^[\]]*]|@{([-.\w]+)}/g;
const VARIABLE_OR_FLAVOR = /\[[^[\]]*]|@{[-.\w]+}|@[-.\w]+/g;

export default function parse(wrapped, formula, data = {}) {
    if (!formula || typeof formula !== "string") return wrapped(formula, data);

    // While parsing a formula, Foundry parses its nested parts again, often many times. These are already transformed.
    if (isParsing) return wrapped(formula, data);

    const newFormula = resolveData(transform(formula), data);
    isParsing = true;
    try {
        return wrapped(newFormula, data);
    } finally {
        isParsing = false;
    }
}

/**
 * Transform the extended syntax into a formula Foundry understands.
 * Formulas that can't be parsed are returned as they are, so that Foundry can handle and report them.
 * @param {string} formula
 * @returns {string}
 */
function transform(formula) {
    if (formulaCache.has(formula)) return formulaCache.get(formula);

    let newFormula = formula;
    try {
        const start = Date.now();
        newFormula = RollGrammar.parse(formula);
        if (isChanged(formula, newFormula)) {
            console.debug("Better Roll Formulas | formula transformed", {
                oldFormula: formula,
                newFormula,
                executionTime: (Date.now() - start) + " ms"
            })
        }
    } catch (e) {
        console.debug("Better Roll Formulas | Failed to parse formula, passing it on unchanged:", formula, e);
    }
    formulaCache.set(formula, newFormula);
    return newFormula;
}

/**
 * Handle the variables Foundry's own data replacement can't deal with. All others are left for Foundry to replace.
 * @param {string} formula  The transformed formula
 * @param {object} data     The roll data
 * @returns {string}
 */
function resolveData(formula, data) {
    formula = resolveArguments(formula, data ?? {});
    if (!formula.includes("@")) return formula;
    const getValue = (variable) => foundry.utils.getProperty(data ?? {}, variable.replace(/[@{}]/g, ""));

    // Foundry replaces missing values with 0, which ifNull couldn't tell apart from an actual 0
    formula = formula.replace(NULLABLE_VARIABLE, (match, variable) => {
        return getValue(variable) == null ? `ifNull(${MISSING_VALUE}, ` : match;
    });

    // Values are inserted after the formula has been transformed, so extended syntax inside them needs its own pass
    formula = formula.replace(VARIABLE_OR_FLAVOR, (match) => {
        if (match.startsWith("[")) return match;
        const value = getValue(match);
        if (typeof value !== "string" || !value.trim()) return match;
        const newValue = resolveArguments(transform(value.trim()), data);
        return isChanged(value, newValue) ? newValue : match;
    });

    // Foundry only supports @{variable} since version 14
    return formula.replace(BRACED_VARIABLE_OR_FLAVOR, (match, variable) => {
        return variable ? foundry.dice.Roll.replaceFormulaData(`@${variable}`, data ?? {}, {missing: "0"}) : match;
    });
}

function isChanged(oldFormula, newFormula) {
    return oldFormula.replaceAll(" ", "") !== newFormula.replaceAll(" ", "");
}
