import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import peggy from "peggy";
import {parse} from "../modules/dice/grammar.mjs";

const cases = {
    "native formulas": {
        "+1d4": "1d4",
        "-1d4": "-1d4",
        "+d6": "d6",
        "1d20 + 5 + +1d4": "1d20 + 5 + 1d4",
        "1d20 + 5 + -1d4": "1d20 + 5 + -1d4",
        "1D20": "1D20",
        "4dF": "4dF",
        "-{1d6,1d8}kh": "-{1d6, 1d8}kh",
        "2d20kh + (@mod)": "2d20kh + (@mod)",
        "2d20kh - (2)d6": "2d20kh - (2)d6",
        "{1d6, 1d8}kh + (2)": "{1d6, 1d8}kh + (2)",
        "2 + 10 % 4": "2 + 10 % 4",
        "((1 + 1))d6[fire]": "(1 + 1)d6[fire]",
        "-fire": "-fire",
        "eq(foo:bar, foo?)": "eq(foo:bar, foo?)",
        "2d20kl1 + 3[cold]": "2d20kl1 + 3[cold]",
        "(1d4)d(1d6)": "(1d4)d(1d6)",
        "{1d6, 1d8}[cold]": "{1d6, 1d8}[cold]",
        "random()": "random()",
        "1d6 * .5": "1d6 * 0.5",
        "{{1d6, 1d8}kh, 1d10}kl": "{{1d6, 1d8}kh, 1d10}kl"
    },
    "variables": {
        "1@scale.monk.die + @mod": "1@scale.monk.die + @mod",
        "(2)@die": "(2)@die",
        "@prof@die[fire]": "@prof@die[fire]",
        "(@mod)d@faces": "(@mod)d@faces",
        "@{n}d@{faces}kh@{keep} + @{a.b-c}": "@{n}d@{faces}kh@{keep} + @{a.b-c}",
        "@mod-1": "@mod - 1",
        "@a.c-d": "@a.c-d"
    },
    "precedence": {
        "2 + 3 ** 2": "2 + pow(3, 2)",
        "2 ** 3 ** 2": "pow(2, pow(3, 2))",
        "3 > 1 + 5": "gt(3, 1 + 5)",
        "1 || 0 && 0": "or(1, and(0, 0))",
        "1 | 2 ^ 3 & 4": "bitOr(1, bitXOr(2, bitAnd(3, 4)))",
        "1 << 2 + 1 > 3 = 1": "eq(gt(leftShift(1, 2 + 1), 3), 1)",
        "16 >>> 2 >> 1": "rightShift(unsignedRightShift(16, 2), 1)",
        "!1 ? 2 : 3": "ifThenElse(not(1), 2, 3)",
        "!0 + 5": "not(0) + 5",
        "@a ?? @b ?? 3": "ifNull(@a, ifNull(@b, 3))",
        "0 ? 1 : 1 ? 2 : 3": "ifThenElse(0, 1, ifThenElse(1, 2, 3))"
    },
    "operators": {
        "1 == 2": "eq(1, 2)",
        "1 != 2": "neq(1, 2)",
        "1 = 2": "eq(1, 2)",
        "1 === 2": "eq(1, 2)",
        "1 !== 2": "neq(1, 2)",
        "1 <= 2": "lte(1, 2)",
        "1 || 2": "or(1, 2)",
        "1 ?? 2": "ifNull(1, 2)",
        "5 & 6": "bitAnd(5, 6)",
        "5 | 6": "bitOr(5, 6)",
        "5 ^ 6": "bitXOr(5, 6)",
        "8 << 1": "leftShift(8, 1)",
        "8 >> 1": "rightShift(8, 1)",
        "8 >>> 1": "unsignedRightShift(8, 1)",
        "!1": "not(1)",
        "1 ?: 2": "or(1, 2)",
        "~5": "bitFlip(5)",
        "1d6 > 3 && 1d8 < 2": "and(gt(1d6, 3), lt(1d8, 2))",
        "1d20+5>=@dc?1:0": "ifThenElse(gte(1d20 + 5, @dc), 1, 0)",
        "max(1d6, 1d8 > 3)": "max(1d6, gt(1d8, 3))"
    },
    "labels are not changed": {
        "1d6[a > b ? c]": "1d6[a > b ? c]",
        "1d6[let(x, 1, x)] + 1": "1d6[let(x, 1, x)] + 1"
    },
    "extended dice": {
        "{1d6, floor(1d8 / 2)}kh": "{1d6, floor(1d8 / 2)}kh",
        "4d6adv<3": "4d6adv<3",
        "4d6xrc2=6": "4d6xrc2=6",
        "1d6>3 ? 1 : 0": "ifThenElse(gt(1d6, 3), 1, 0)",
        "@mod>2?1d6:0": "ifThenElse(gt(@mod, 2), 1d6, 0)",
        "4d6xc>=5": "4d6xc>=5",
        "-floor(5 / 2)d6": "-(floor(5 / 2))d6",
        "1d20 + (1 > 0 ? 2 : 0) + -1d4": "1d20 + (ifThenElse(gt(1, 0), 2, 0)) + -1d4",
        "4d6kh(@mod + 1)": "4d6kh⟦@mod␣＋␣1⟧"
    },
    "let": {
        "let(damage, 2d6, damage + 1d6[damage])": "let(_0damage, 2d6, _0damage + 1d6[damage])",
        "let(x, 1d6, let(y, x, x * y + @x))": "let(_0x, 1d6, let(_0y, _0x, _0x * _0y + @x))",
        "let(x, 1d6, x)d6": "(let(_0x, 1d6, _0x))d6",
        "let(x, 2, 4d6kh(x)cs>=x)": "let(_0x, 2, 4d6kh⟦_0x⟧cs>=_0x)"
    }
};

for (const [name, formulas] of Object.entries(cases)) {
    test(name, () => {
        for (const [formula, expected] of Object.entries(formulas)) {
            assert.equal(parse(formula), expected, formula);
            assert.equal(parse(expected), expected, `${expected} should not change when parsed again`);
        }
    });
}

test("let names have to be unique", () => {
    assert.throws(() => parse("let(x, 1, let(x, 2, x))"), /already defined/);
});

test("invalid formulas are rejected", () => {
    for (const formula of ["", "1d20 >", "1 +", "1 ? 2", "(1d6", "1d6)", "{1d6"]) {
        assert.throws(() => parse(formula), {name: "SyntaxError"}, formula);
    }
});

test("grammar.mjs has been generated from the current grammar", async () => {
    const read = async (name) => {
        const content = await readFile(new URL(`../modules/dice/${name}`, import.meta.url), "utf8");
        return content.replaceAll("\r\n", "\n").trim();
    };
    const generated = peggy.generate(await read("grammar.pegjs"), {output: "source", format: "es", cache: true});
    assert.ok(generated.trim() === await read("grammar.mjs"), "Run npm run grammar");
});

/* The coverage report leaves out grammar.mjs, as most of it is Peggy's own code. This covers our part of it. */
test("every action of the grammar is used", async () => {
    const source = await readFile(new URL("../modules/dice/grammar.mjs", import.meta.url), "utf8");
    const actions = [];
    const used = globalThis.usedActions = new Set();
    const counted = source.replace(/(peg\$f\d+) = function\(.*?\) \{(.*)/g, (match, name, code) => {
        actions.push([name, code.trim()]);
        return `${match.slice(0, match.length - code.length)} globalThis.usedActions.add("${name}");${code}`;
    });
    assert.ok(actions.length > 0);

    const parser = await import(`data:text/javascript,${encodeURIComponent(counted)}`);
    for (const group of Object.values(cases)) Object.keys(group).forEach((formula) => parser.parse(formula));
    delete globalThis.usedActions;
    assert.deepEqual(actions.filter(([name]) => !used.has(name)), []);
});

test("deeply nested formulas don't take exponentially longer", () => {
    // Without Peggy's cache, every level takes four times as long, which is about 10 seconds for 10 levels
    const start = performance.now();
    parse("floor(".repeat(10) + "@level" + " / 2)".repeat(10));
    assert.ok(performance.now() - start < 1000);
});
