import {test} from "node:test";
import assert from "node:assert/strict";
import {applyModifiers, assertAllDiceRolled, installFoundry, setDice} from "./support/foundry.mjs";
import {dice, pool} from "../modules/dice/modifiers/_module.mjs";

const {Die, PoolTerm} = installFoundry();
Object.assign(Die.MODIFIERS, dice);
Object.assign(PoolTerm.MODIFIERS, pool);

async function roll(formula, results) {
    const [, number, faces, modifiers] = formula.match(/^(\d+)d(\d+)(.*)$/);
    setDice(...results);
    const die = new Die({number: Number(number), faces: Number(faces), modifiers: [modifiers]});
    await die.evaluate();
    assertAllDiceRolled(formula);
    return die;
}

/* Formula: [all dice in the order they are rolled, total] */
const diceCases = {
    "adv and dis": {
        "4d6adv": [[1, 5, 3, 6, 4, 2, 3, 1], 18],
        "4d6dis": [[1, 5, 3, 6, 4, 2, 3, 1], 7],
        "4d6adv<3": [[1, 2, 3, 6, 4, 1], 15],
        "4d6adv1": [[1, 2, 3, 6, 4], 15],
        "3d6dis6": [[1, 2, 6, 4], 7],
        "2d6ADV": [[1, 1, 2, 2], 4]
    },
    "compounding dice": {
        "4d6xc": [[1, 3, 5, 6, 4], 19],
        "3d6xc>=5": [[5, 1, 6, 2, 3], 17],
        "3d6xc5": [[5, 1, 6, 2], 14],
        "2d6xc": [[6, 1, 6], 13],
        "3d6xrc": [[6, 6, 1, 6, 2, 3], 24],
        "3d6xrc2=6": [[6, 6, 1, 6, 6], 25],
        "3d6xc1=6": [[6, 6, 1, 6], 19],
        "3d6xc0=6": [[6, 6, 1], 13]
    },
    "penetrating dice": {
        "3d6xp": [[6, 1, 2, 4], 12],
        "2d6xp": [[6, 1, 1], 7],
        "3d6xrp": [[6, 1, 2, 6, 3], 16],
        "3d6xp1=6": [[6, 6, 1, 6], 18],
        "3d6xrp2=6": [[6, 6, 1, 6, 6], 23],
        "2d6xc>": [[6, 5], 11]
    },
    "km": {
        "3d6km": [[6, 1, 3], 3],
        "4d6km": [[6, 1, 3, 4], 3],
        "4d6km2": [[6, 1, 3, 4], 7],
        "2d6km5": [[2, 3], 5],
        "2d6km0": [[2, 3], 0]
    },
    "match": {
        "4d6match": [[3, 3, 3, 5], 3],
        "3d6match": [[1, 2, 3], 1]
    },
    "ds": {
        "3d6ds": [[1, 6, 6], 25],
        "3d6ds>=5": [[1, 5, 6], 23]
    },
    "mx, mn and set": {
        "4d6mx": [[1, 3, 5, 6], 20],
        "4d6mx<=3": [[1, 3, 5, 6], 23],
        "4d6mn": [[1, 3, 5, 6], 10],
        "3d6set4": [[6, 3, 5], 12],
        "3d6set2<=3": [[6, 3, 1], 10]
    },
    "u": {
        "4d6u": [[1, 1, 5, 6, 1, 2], 14],
        "3d2u": [[1, 2, 2], 5]
    },
    "combined modifiers": {
        "4d6matchds=1": [[2, 2, 5, 5], 2],
        "2d6xcmatch": [[4, 6, 2], 1],
        "2d6advkm": [[1, 2, 3, 4], 3]
    }
};

for (const [name, formulas] of Object.entries(diceCases)) {
    test(name, async () => {
        for (const [formula, [results, total]] of Object.entries(formulas)) {
            assert.equal((await roll(formula, results)).total, total, formula);
        }
    });
}

test("sorting dice", async () => {
    const order = async (formula) => (await roll(formula, [2, 6, 1, 4])).results.map((r) => r.result);
    assert.deepEqual(await order("4d6s"), [1, 2, 4, 6]);
    assert.deepEqual(await order("4d6sa"), [1, 2, 4, 6]);
    assert.deepEqual(await order("4d6sd"), [6, 4, 2, 1]);
});

test("set marks results the die has no side for", async () => {
    for (const [formula, hidden] of [["1d6set9", true], ["1d6set0", true], ["1d6set5", undefined]]) {
        assert.equal((await roll(formula, [6])).results[1].hidden, hidden, formula);
    }
});

test("adv only affects dice that are still kept", async () => {
    const die = new Die({number: 2, modifiers: ["adv"], results: [
        {result: 1, active: false, discarded: true},
        {result: 2, active: true}
    ]});
    setDice(5);
    await die.evaluate();
    assertAllDiceRolled("adv");
    assert.equal(die.total, 5);
});

test("u stops once every side has been rolled, even if there are more dice", async () => {
    const die = await roll("4d2u", [1, 2, 2, 1]);
    assert.equal(die.results.length, 4);
});

test("exploding dice give up instead of rolling forever", async () => {
    for (const modifier of ["xrc", "xrp"]) {
        setDice(...Array(1100).fill(6));
        const die = new Die({modifiers: [`${modifier}>=1`]});
        await assert.rejects(die.evaluate(), /Maximum recursion depth/, modifier);
    }
});

test("pools", async () => {
    const cases = {
        km: [[6, 1, 3], 3],
        match: [[4, 2, 4], 2],
        "ds>=5": [[1, 5, 6], 23],
        min3: [[1, 2, 5], 11],
        max3: [[1, 2, 5], 6]
    };
    for (const [modifier, [results, total]] of Object.entries(cases)) {
        const term = new PoolTerm(results, modifier);
        await applyModifiers(term);
        assert.equal(term.total, total, modifier);
    }
});

test("sorting a pool keeps its rolls and results together", async () => {
    for (const [modifier, expected] of [["s", [1, 3, 5]], ["sa", [1, 3, 5]], ["sd", [5, 3, 1]]]) {
        const term = new PoolTerm([1, 5, 3], modifier);
        await applyModifiers(term);
        assert.deepEqual(term.results.map((r) => r.result), expected, modifier);
        assert.deepEqual(term.rolls.map((r) => r.total), expected, modifier);
    }
});

test("modifiers reject text they don't understand", async () => {
    for (const [name, modifiers] of Object.entries({dice, pool})) {
        for (const [key, modifier] of Object.entries(modifiers)) {
            // Foundry's own modifiers handle these
            if (name === "pool" && ["min", "max"].includes(key)) continue;
            const term = new Die({results: [{result: 1, active: true}]});
            assert.equal(await modifier.call(term, "?"), false, `${name}: ${key}`);
        }
    }
    assert.equal(pool.ds.call(new PoolTerm([1, 2], "ds"), "ds"), false, "Pools have no highest side");
});

test("dropped dice are ignored", async () => {
    for (const modifier of ["adv", "dis", "xc", "xrc", "xp", "xrp", "mx=6", "mn", "set3", "u", "ds", "match", "km"]) {
        const dropped = {result: 6, active: false, discarded: true};
        const die = new Die({modifiers: [modifier], results: [dropped]});
        setDice();
        await die.evaluate();
        assert.deepEqual(die.results, [{result: 6, active: false, discarded: true}], modifier);
    }
});
