import * as dice from './dice/_module.mjs'
import {onDiceSoNiceRollStart} from './integrations/diceSoNice.mjs'

Hooks.on("diceSoNiceRollStart", onDiceSoNiceRollStart);

/* Modifiers of the game system take priority. dnd5e for example uses its own "adv" for every roll with advantage. */
function registerModifiers(termClass, modifiers) {
    for (const [key, value] of Object.entries(modifiers)) {
        if (!(key in termClass.MODIFIERS)) termClass.MODIFIERS[key] = value;
    }
}

Hooks.once("init", () => {
    console.log("Better Roll Formulas | Initializing Better Roll Formulas")

    const diceFunctions = dice.functions;
    console.debug(`Better Roll Formulas | Registering Dice Functions`);
    for(let [key, value] of Object.entries(diceFunctions)) {
        CONFIG.Dice.functions[key.replace(/_/, "")] = value;
    }

    registerModifiers(CONFIG.Dice.termTypes.PoolTerm, dice.modifiers.pool);
    registerModifiers(CONFIG.Dice.terms.d, dice.modifiers.dice);
    console.debug(`Better Roll Formulas | Registering Dice Modifiers`);

    libWrapper.register(
        "better-roll-formulas",
        "Roll.prototype.constructor.parse",
        dice.parse.bind(this),
        libWrapper.WRAPPER
    );

    CONFIG.Dice.termTypes.FunctionTerm = dice.createFunctionTerm();
    libWrapper.register(
        "better-roll-formulas",
        "Roll.prototype.constructor.identifyFulfillableTerms",
        dice.identifyFulfillableTerms,
        libWrapper.WRAPPER
    );
})