import {test} from "node:test";
import assert from "node:assert/strict";
import {installFoundry} from "./support/foundry.mjs";
import parse from "../modules/dice/rollParse.mjs";
import {bindValue} from "../modules/dice/bindings.mjs";

installFoundry();
const data = {mod: 3, half: 2.5, zero: 0, none: null, a: {b: 2}, bonus: "1 > 0 ? 2 : 3", die: "d6"};

/** The formula that is passed on to Foundry */
const parseWith = (formula) => parse((result) => result, formula, data);

test("variables", () => {
    const cases = {
        "1d6 + @mod": "1d6 + @mod",
        "1d6 + @{mod}": "1d6 + 3",
        "@{a.b}d6": "2d6",
        "@{missing} + 1": "0 + 1",
        "1d6[@{mod}]": "1d6[@{mod}]",
        "2@die": "2@die",
        "@bonus + 1": "ifThenElse(gt(1, 0), 2, 3) + 1"
    };
    for (const [formula, expected] of Object.entries(cases)) assert.equal(parseWith(formula), expected, formula);
});

test("?? only replaces missing variables", () => {
    assert.equal(parseWith("@missing ?? 7"), "ifNull(_0null, 7)");
    assert.equal(parseWith("@none ?? 7"), "ifNull(_0null, 7)");
    assert.equal(parseWith("@{missing} ?? 7"), "ifNull(_0null, 7)");
    assert.equal(parseWith("@zero ?? 7"), "ifNull(@zero, 7)");
});

test("calculated modifier arguments", () => {
    const cases = {
        "4d6kh(@mod - 1)": "4d6kh2",
        "4d6kh(@half)": "4d6kh2",
        "4d6kh(@mod - 5)": "4d6kh0",
        "4d6r<(@a.b + 1)": "4d6r<3"
    };
    for (const [formula, expected] of Object.entries(cases)) assert.equal(parseWith(formula), expected, formula);
    assert.throws(() => parseWith("4d6kh(1d4)"), /can't contain dice/);
});

test("let bindings are replaced with their value", () => {
    const body = parseWith("let(x, 1d6, 4d6kh(x - 1)cs>=x + x[x])").match(/1d6, (.*)\)$/)[1];
    assert.equal(bindValue(body, "_0x", 3), "4d6kh2cs>=3 + 3[x]");
    assert.equal(bindValue("_0x + _0xy", "_0x", 3), "3 + _0xy");
});

test("formulas that can't be parsed are passed on unchanged", () => {
    for (const formula of ["1d20 >", "(1d6", "1 ? 2", ""]) assert.equal(parseWith(formula), formula);
});

test("bindings can be objects and very small numbers", () => {
    assert.equal(bindValue("lookup(0, _0x)", "_0x", {a: 1}), 'lookup(0, ᚖ{"a":1}ᚖ)');
    assert.equal(bindValue("_0x + 1", "_0x", 1e-7), "0.0000001000 + 1");
    assert.equal(bindValue("4d6cs>=_0x", "_0x", "text"), "4d6cs>=0");
});

test("anything that isn't a formula is passed on", () => {
    const wrapped = (...args) => args;
    assert.deepEqual(parse(wrapped, 5, data), [5, data]);
    assert.deepEqual(parse(wrapped, undefined), [undefined, {}]);
    assert.deepEqual(parse(wrapped, "@{mod} + @mod", null), ["0 + @mod", null]);
    assert.deepEqual(parse(wrapped, "@mod ?? @bonus", null), ["ifNull(_0null, @bonus)", null]);
});

test("nested parts that Foundry parses again are passed on unchanged", () => {
    const nested = [];
    const result = parse((formula) => {
        nested.push(parseWith("5 > 4"), parseWith("@bonus"));
        return formula;
    }, "6 > 4", data);
    assert.equal(result, "gt(6, 4)");
    assert.deepEqual(nested, ["5 > 4", "@bonus"]);
    assert.equal(parseWith("5 > 4"), "gt(5, 4)", "The next formula is transformed again");
});

test("formulas are still transformed after one that Foundry rejects", () => {
    const reject = () => { throw new Error("rejected"); };
    assert.throws(() => parse(reject, "1d6", data), /rejected/);
    assert.equal(parseWith("7 > 4"), "gt(7, 4)");
});

test("a formula is only transformed once", (t) => {
    const debug = t.mock.method(console, "debug", () => {});
    assert.equal(parseWith("8 > 4"), "gt(8, 4)");
    assert.equal(parseWith("8 > 4"), "gt(8, 4)");
    assert.equal(debug.mock.callCount(), 1);
});
