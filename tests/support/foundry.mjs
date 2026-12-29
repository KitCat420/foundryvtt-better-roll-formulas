/*
 * A small stand-in for the parts of Foundry the module uses, so that the tests run without Foundry.
 * It only knows what the tests need. How the module works with the real classes has to be checked in a world.
 */
import assert from "node:assert/strict";

let queue = [];

/** Set the results of all following dice. Rolling more dice than that is an error, which also stops endless loops. */
export function setDice(...results) {
    queue = [...results];
}

export function assertAllDiceRolled(message) {
    assert.deepEqual(queue, [], `${message}: not all dice were rolled`);
}

function nextResult() {
    if (!queue.length) throw new Error("More dice were rolled than expected");
    return queue.shift();
}

class RollTerm {
    static isDeterministic(term) {
        return term.isDeterministic;
    }
}

export class DiceTerm extends RollTerm {
    static MODIFIERS = {};

    static compareResult(result, comparison, target) {
        switch (comparison) {
            case "=": return result === target;
            case "<": return result < target;
            case "<=": return result <= target;
            case ">": return result > target;
            case ">=": return result >= target;
        }
    }

    constructor({number = 1, faces = 6, modifiers = [], results = []} = {}) {
        super();
        Object.assign(this, {faces, modifiers, results});
        this._number = number;
    }

    get number() {
        return this._number;
    }

    get total() {
        return this.results.filter((r) => r.active).reduce((sum, r) => sum + (r.count ?? r.result), 0);
    }

    async roll() {
        const result = {result: nextResult(), active: true};
        this.results.push(result);
        return result;
    }

    async evaluate() {
        while (this.results.length < this.number) await this.roll();
        await applyModifiers(this);
        return this;
    }
}

class Die extends DiceTerm {
    minimum(modifier) {
        const limit = Number(modifier.match(/\d+/)[0]);
        for (const r of this.results) r.count = Math.max(r.result, limit);
    }

    maximum(modifier) {
        const limit = Number(modifier.match(/\d+/)[0]);
        for (const r of this.results) r.count = Math.min(r.result, limit);
    }
}

export class PoolTerm extends RollTerm {
    static MODIFIERS = {};

    constructor(results, modifiers) {
        super();
        this.modifiers = [modifiers];
        this.results = results.map((result) => ({result, active: true}));
        this.rolls = results.map((total) => ({total}));
    }

    get total() {
        return Object.getOwnPropertyDescriptor(DiceTerm.prototype, "total").get.call(this);
    }
}

export async function applyModifiers(term) {
    const names = Object.keys(term.constructor.MODIFIERS).sort((a, b) => b.length - a.length);
    const pattern = new RegExp(`(${names.join("|")})[^a-z]*`, "gi");
    for (const modifiers of term.modifiers) {
        const matches = [...modifiers.matchAll(pattern)];
        assert.equal(matches.map(([match]) => match).join(""), modifiers, `Unknown modifier in ${modifiers}`);
        for (const [modifier, name] of matches) {
            const result = await term.constructor.MODIFIERS[name.toLowerCase()].call(term, modifier);
            assert.notEqual(result, false, `${modifier} was not applied`);
        }
    }
}

/* Supports numbers, plain dice such as 2d6, sums and products of numbers, variables and text */
class Roll {
    static create(formula, data) {
        return new this(formula, data);
    }

    static replaceFormulaData(formula, data, {missing}) {
        return formula.replace(/@([-.\w]+)/g, (_match, name) => foundry.utils.getProperty(data, name) ?? missing);
    }

    constructor(formula, data = {}) {
        this.formula = Roll.replaceFormulaData(String(formula), data, {missing: "0"});
        const [, number, faces] = this.formula.match(/^(\d+)d(\d+)$/) ?? [];
        this.dice = number ? [new Die({number: Number(number), faces: Number(faces)})] : [];
    }

    get isDeterministic() {
        return !/\dd\d/.test(this.formula);
    }

    get product() {
        return this.total;
    }

    evaluateSync() {
        assert.ok(this.isDeterministic, `${this.formula} can't be evaluated synchronously`);
        this.total = /^[\d\s.+*()-]+$/.test(this.formula) ? Function(`return ${this.formula}`)() : this.formula;
        this._evaluated = true;
        return this;
    }

    async evaluate() {
        if (this.isDeterministic) return this.evaluateSync();
        assert.ok(this.dice.length, `The stand-in can't roll ${this.formula}`);
        await this.dice[0].evaluate();
        this.total = this.dice[0].total;
        this._evaluated = true;
        return this;
    }

    propagateFlavor() {}
}

export class FunctionTerm extends RollTerm {
    constructor(fn, ...terms) {
        super();
        this.fn = fn;
        this.terms = terms;
        this.rolls = terms.map((term) => Roll.create(term));
    }

    get function() {
        return CONFIG.Dice.functions[this.fn];
    }

    get dice() {
        return this.rolls.flatMap((roll) => roll.dice);
    }

    get isDeterministic() {
        return this.rolls.every((roll) => roll.isDeterministic);
    }

    async evaluate(options) {
        await this._evaluate(options);
        this._evaluated = true;
        return this;
    }

    async _evaluate() {
        for (const roll of this.rolls) await roll.evaluate();
        this.result = this.function(...this.rolls.map((roll) => roll.total));
        return this;
    }
}

/** Reset all global state and return the registered hooks and wrappers. */
export function installFoundry() {
    for (const termClass of [Die, PoolTerm]) termClass.MODIFIERS = {};
    const hooks = {}, wrappers = {};
    const addHook = (name, callback) => hooks[name] = callback;

    globalThis.foundry = {
        dice: {Roll, terms: {RollTerm, DiceTerm, Die, PoolTerm, FunctionTerm}},
        utils: {getProperty: (object, path) => path.split(".").reduce((value, key) => value?.[key], object)}
    };
    globalThis.CONFIG = {Dice: {functions: {}, terms: {d: Die}, termTypes: {PoolTerm, FunctionTerm}}};
    globalThis.Hooks = {on: addHook, once: addHook};
    globalThis.libWrapper = {register: (_module, target, wrapper) => wrappers[target] = wrapper};
    console.debug = () => {};
    return {hooks, wrappers, Die, PoolTerm};
}
