import {test} from "node:test";
import assert from "node:assert/strict";
import {glob} from "node:fs/promises";
import {FunctionTerm, installFoundry} from "./support/foundry.mjs";
import {onDiceSoNiceRollStart} from "../modules/integrations/diceSoNice.mjs";

const {hooks, wrappers, Die, PoolTerm} = installFoundry();
const systemModifier = () => {};
Die.MODIFIERS.adv = systemModifier;
await import("../modules/betterRollFormulas.mjs");
hooks.init();

test("modifiers of the game system are not overwritten", () => {
    assert.equal(Die.MODIFIERS.adv, systemModifier);
    assert.equal(typeof Die.MODIFIERS.dis, "function");
    assert.equal(typeof PoolTerm.MODIFIERS.km, "function");
});

test("functions, wrappers and hooks are registered", () => {
    for (const name of ["if", "let", "ifThenElse", "tier"]) {
        assert.equal(typeof CONFIG.Dice.functions[name], "function", name);
    }
    assert.ok(CONFIG.Dice.termTypes.FunctionTerm.prototype instanceof FunctionTerm);
    assert.deepEqual(Object.keys(wrappers).sort(), [
        "Roll.prototype.constructor.identifyFulfillableTerms",
        "Roll.prototype.constructor.parse"
    ]);
    assert.equal(hooks.diceSoNiceRollStart, onDiceSoNiceRollStart);
});

class SavedRoll {
    static fromJSON(json) {
        return Object.assign(new this(), JSON.parse(json));
    }

    /* Like Foundry's, it leaves out the data and the flags Dice So Nice adds */
    toJSON() {
        return {dice: this.dice};
    }
}

/** Evaluate a die, and return the roll Dice So Nice shows for it */
async function show(options, modifiers, results) {
    const {setDice} = await import("./support/foundry.mjs");
    setDice(...results);
    const die = await new Die({...options, modifiers: [modifiers]}).evaluate();
    const roll = Object.assign(new SavedRoll(), {
        dice: [{number: die.number, results: die.results}], data: {actorId: "a"}, ghost: true
    });
    const before = JSON.stringify(roll);
    const context = {roll};
    onDiceSoNiceRollStart("id", context);
    assert.equal(JSON.stringify(roll), before, "The original roll must not change");
    return context.dsnRoll;
}

test("Dice So Nice shows the rolled faces", async () => {
    const faces = (roll) => roll.dice[0].results.map((r) => r.result);
    const compound = await show({number: 3}, "xc", [6, 2, 4, 5]);
    assert.deepEqual(faces(compound), [6, 2, 4, 5]);
    assert.ok(compound.dice[0].results.every((r) => r.active && !r.rerolled));
    assert.deepEqual(faces(await show({number: 2}, "xrc", [6, 1, 6, 3])), [6, 1, 6, 3]);
    assert.deepEqual(faces(await show({number: 2}, "xp", [6, 2, 1])), [6, 2, 1]);
});

test("Dice So Nice keeps private rolls private", async () => {
    const roll = await show({number: 1}, "xc", [6, 5]);
    assert.equal(roll.ghost, true);
    assert.deepEqual(roll.data, {actorId: "a"});
});

test("Dice So Nice throws both dice of a pair at once", async () => {
    const roll = await show({number: 2}, "dis", [1, 5, 3, 2]);
    assert.equal(roll.dice[0].number, 4);
});

test("Dice So Nice gets the original roll if nothing has to change", async () => {
    assert.equal(await show({number: 3}, "km", [1, 2, 3]), undefined);
});

test("every file is loaded, as the coverage report leaves out the others", async () => {
    const root = new URL("../", import.meta.url);
    for await (const file of glob("modules/**/*.mjs", {cwd: root})) {
        assert.ok(await import(new URL(file.replaceAll("\\", "/"), root)), file);
    }
});
