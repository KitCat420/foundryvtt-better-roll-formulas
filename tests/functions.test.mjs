import {test} from "node:test";
import assert from "node:assert/strict";
import {assertAllDiceRolled, FunctionTerm, installFoundry, setDice} from "./support/foundry.mjs";
import * as functions from "../modules/dice/functions/_module.mjs";
import createFunctionTerm, {identifyFulfillableTerms} from "../modules/dice/functionTerm.mjs";

installFoundry();
Object.assign(CONFIG.Dice.functions, functions);
const LazyFunctionTerm = CONFIG.Dice.termTypes.FunctionTerm = createFunctionTerm();

test("degrees", () => {
    const expected = {9: -2, 10: -1, 14: -1, 15: 0, 19: 0, 20: 1, 25: 2};
    for (const [total, result] of Object.entries(expected)) {
        assert.equal(functions.degrees(Number(total), 15, 5), result, total);
    }
    assert.equal(functions.degrees(17, 15), 2);
});

test("within includes both ends, between doesn't", () => {
    assert.deepEqual([0, 1, 2, 3, 4].map((n) => functions.within(n, 1, 3)), [0, 1, 1, 1, 0]);
    assert.deepEqual([0, 1, 2, 3, 4].map((n) => functions.between(n, 1, 3)), [0, 0, 1, 0, 0]);
});

test("tier, odd, lookup and ifNull", () => {
    assert.deepEqual([0, 1, 4, 5, 17].map((level) => functions.tier(level, 1, 5, 11, 17)), [0, 1, 1, 2, 4]);
    assert.deepEqual([-3, -2, 0, 1].map((n) => functions.odd(n)), [1, 0, 0, 1]);
    assert.equal(functions.lookup(1, 9, 0), 0);
    assert.equal(functions.lookup(7, 9, 0), 9);
    assert.equal(functions.ifNull(0, 5), 0);
    assert.equal(functions.ifNull("null", 5), 5);
});

/* Function and arguments, the dice that are rolled, the result */
const lazyCases = [
    [["ifThenElse", "1", "1d6", "1d8"], [4], 4],
    [["ifThenElse", "0", "1d6", "1d8"], [7], 7],
    [["_if", "0", "1d6"], [], 0],
    [["_if", "1d6", "1d8"], [2, 5], 5],
    [["and", "0", "1d6"], [], 0],
    [["and", "1", "1d6", "1d8"], [2, 5], 5],
    [["or", "3", "1d6"], [], 3],
    [["or", "0", "1d6"], [2], 2],
    [["ifNull", "0", "1d6"], [], 0],
    [["ifNull", "_0null", "1d6"], [4], 4],
    [["lookup", "1", "1d6", "1d8", "1d10"], [5], 5],
    [["lookup", "9", "1d6", "1d8"], [3], 3],
    [["_let", "_0x", "1d6", "_0x + _0x"], [4], 8],
    [["_let", "_0x", "1d6", "7"], [4], 7]
];

test("lazy functions only roll the dice they need", async () => {
    for (const [args, dice, result] of lazyCases) {
        const name = args.join(", ");
        setDice(...dice);
        const term = await new LazyFunctionTerm(...args).evaluate();
        assertAllDiceRolled(name);
        assert.equal(term.result, result, name);
        assert.equal(term.dice.length, dice.length, `${name}: dice that weren't rolled must not be displayed`);
        assert.ok(term.rolls.every((roll) => roll._evaluated), `${name}: no roll may be left unevaluated`);
    }
});

test("functions that are not lazy roll all of their arguments", async () => {
    setDice(3, 5);
    const term = await new LazyFunctionTerm("tier", "1d6", "1d8", "2").evaluate();
    assertAllDiceRolled("tier");
    assert.equal(term.result, 1);
});

test("let explains how it is used", () => {
    assert.throws(() => functions._let(), /let needs a name/);
    assert.throws(() => functions._let.lazy("d6", "1", "2").next(), /let needs a name/);
    assert.throws(() => functions._let.lazy("_0x", "1").next(), /let needs a name/);
});

test("manual entry only asks for dice that are certain to be rolled", () => {
    const listDice = (term) => identifyFulfillableTerms(() => term.dice.map((die) => die.faces));
    assert.deepEqual(listDice(new LazyFunctionTerm("ifThenElse", "1d20", "1d6", "1d8")), [20]);
    assert.deepEqual(listDice(new LazyFunctionTerm("_let", "_0x", "1d6", "1d8")), [6]);
    assert.deepEqual(listDice(new LazyFunctionTerm("tier", "1d6", "1d8")), [6, 8]);

    const term = new LazyFunctionTerm("ifThenElse", "1d20", "1d6", "1d8");
    assert.throws(() => identifyFulfillableTerms(() => { throw new Error("failed"); }), /failed/);
    assert.equal(term.dice.length, 3, "Everywhere else, all dice are listed");
});

test("the function class of the game system is extended", () => {
    class SystemFunctionTerm extends FunctionTerm {}
    const previous = CONFIG.Dice.termTypes.FunctionTerm;
    CONFIG.Dice.termTypes.FunctionTerm = SystemFunctionTerm;
    const Extended = createFunctionTerm();
    CONFIG.Dice.termTypes.FunctionTerm = previous;

    assert.ok(Extended.prototype instanceof SystemFunctionTerm);
    assert.equal(Extended.name, "FunctionTerm", "The name is stored in chat messages");
});

/* Every operator and function that only calculates, with values that tell it apart from similar ones */
const calculations = {
    eq: [[1, 1, 1], [1, 2, 0]],
    neq: [[1, 1, 0], [1, 2, 1]],
    gt: [[1, 2, 0], [2, 2, 0], [3, 2, 1]],
    gte: [[1, 2, 0], [2, 2, 1], [3, 2, 1]],
    lt: [[1, 2, 1], [2, 2, 0], [3, 2, 0]],
    lte: [[1, 2, 1], [2, 2, 1], [3, 2, 0]],
    bitAnd: [[6, 3, 2]],
    bitOr: [[6, 3, 7]],
    bitXOr: [[6, 3, 5]],
    bitFlip: [[5, -6]],
    leftShift: [[3, 2, 12]],
    rightShift: [[-8, 1, -4]],
    unsignedRightShift: [[-8, 1, 2147483644]],
    mod: [[7, 3, 1], [-7, 3, -1]],
    round: [[2.5, 3], [2.4, 2], [2.345, 1, 2.3], [1250, -2, 1300]],
    floor: [[2.9, 2], [-2.1, -3], [2.39, 1, 2.3]],
    ceil: [[2.1, 3], [-2.9, -2], [2.31, 1, 2.4]],
    even: [[2, 1], [3, 0], [0, 1], [-2, 1]],
    not: [[0, 1], [5, 0]],
    xor: [[0, 3, 0, 3], [2, 3, 0], [0, 0, 0]],
    and: [[1, 2, 3, 3], [1, 0, 3, 0]],
    or: [[0, 2, 3, 2], [0, 0, 0]],
    _if: [[1, 5, 5], [0, 5, 0]],
    ifThenElse: [[1, 5, 6, 5], [0, 5, 6, 6]],
    lookup: [[0, null]]
};

for (const [name, cases] of Object.entries(calculations)) {
    test(`${name} calculates the right value`, () => {
        for (const [...args] of cases) {
            const result = args.pop();
            assert.equal(functions[name](...args), result, `${name}(${args.join(", ")})`);
        }
    });
}

test("every function is tested", () => {
    const tested = ["degrees", "within", "between", "tier", "odd", "ifNull", "_let", ...Object.keys(calculations)];
    assert.deepEqual(Object.keys(functions).filter((name) => !tested.includes(name)
        && !tested.some((other) => functions[other] === functions[name])), []);
});

test("lazy functions without dice are evaluated synchronously", () => {
    const evaluate = (options, ...args) => new LazyFunctionTerm(...args)._evaluate(options).result;
    assert.equal(evaluate({}, "ifThenElse", "0", "1", "2"), 2);
    assert.equal(evaluate({}, "and", "1", "2"), 2);
    assert.equal(evaluate({}, "or", "0", "0"), 0);
    assert.equal(evaluate({}, "_let", "_0x", "4", "_0x * _0x"), 16);
    assert.equal(evaluate({allowStrings: true}, "lookup", "0"), null);
    assert.equal(evaluate({allowStrings: true}, "ifThenElse", "1", "fire", "cold"), "fire");
    assert.ok(Number.isNaN(evaluate({}, "ifThenElse", "1", "fire", "cold")));
});

test("lazy functions can return objects from the roll data", () => {
    for (const text of ['ᚖ{"a":1}ᚖ', '${"a":1}$']) {
        const term = new LazyFunctionTerm("ifThenElse", "1", text, "0");
        assert.deepEqual(term._evaluate({allowStrings: true}).result, {a: 1}, text);
    }
});

test("arguments that have already been evaluated are not rolled again", async () => {
    setDice(4);
    const term = new LazyFunctionTerm("ifThenElse", "1", "1d6", "1d8");
    await term.rolls[1].evaluate();
    await term.evaluate();
    assert.equal(term.result, 4);

    const sync = new LazyFunctionTerm("ifThenElse", "1", "7", "8");
    sync.rolls[1].evaluateSync();
    assert.equal(sync._evaluate().result, 7);
});

test("arguments know the roll they belong to", async () => {
    setDice(4);
    const term = new LazyFunctionTerm("_if", "1", "1d6");
    term._root = {};
    await term.evaluate();
    assert.ok(term.rolls.every((roll) => roll._root === term._root));
});

test("manual entry copes with incomplete and unknown functions", () => {
    CONFIG.Dice.functions.let = functions._let;
    const listDice = (...args) => identifyFulfillableTerms(() => new LazyFunctionTerm(...args).dice.length);
    assert.equal(listDice("let", "_0x"), 0);
    assert.equal(listDice("unknown", "1d6"), 1);
});

test("unknown functions are left to Foundry", async () => {
    await assert.rejects(new LazyFunctionTerm("unknown", "1").evaluate(), TypeError);
});
