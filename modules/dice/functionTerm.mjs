/**
 * Create a FunctionTerm that supports lazy functions, which only evaluate the arguments they need.
 *
 * A lazy function has a generator function as its `lazy` property. It receives the arguments as formulas, yields the
 * index of an argument to evaluate, and gets its value in return. It can also yield {index, formula} to evaluate another
 * formula in place of the argument. The `first` property is the index of the argument that is always evaluated.
 * @returns {typeof foundry.dice.terms.FunctionTerm}
 */
export default function createFunctionTerm() {
    const {RollTerm} = foundry.dice.terms;
    // Game systems can have their own class, which pf1 for example needs for its sizeRoll function
    const BaseTerm = CONFIG.Dice.termTypes.FunctionTerm;

    // Has to keep the name of the original class, as it is stored in chat messages
    return class FunctionTerm extends BaseTerm {
        /** If true, only the dice that are certain to be rolled are listed. */
        static onlyCertainDice = false;

        get dice() {
            const lazy = FunctionTerm.onlyCertainDice && !this._evaluated && this.function?.lazy;
            return lazy ? this.rolls[this.function.first ?? 0]?.dice ?? [] : super.dice;
        }

        _evaluate(options = {}) {
            if (!this.function?.lazy) return super._evaluate(options);
            const steps = this.function.lazy(...this.terms);
            const used = new Set();
            return RollTerm.isDeterministic(this, options)
                ? this.#evaluateLazySync(steps, used, options)
                : this.#evaluateLazy(steps, used, options);
        }

        async #evaluateLazy(steps, used, options) {
            let step = steps.next();
            while (!step.done) {
                const roll = this.#getRoll(step.value, used);
                if (!roll._evaluated) await roll.evaluate({...options, allowStrings: true});
                step = steps.next(this.#getValue(roll));
            }
            return this.#finish(step.value, used, options);
        }

        #evaluateLazySync(steps, used, options) {
            let step = steps.next();
            while (!step.done) {
                const roll = this.#getRoll(step.value, used);
                if (!roll._evaluated) roll.evaluateSync({...options, allowStrings: true});
                step = steps.next(this.#getValue(roll));
            }
            return this.#finish(step.value, used, options);
        }

        #getRoll(request, used) {
            const {index, formula} = typeof request === "object" ? request : {index: request};
            if (formula !== undefined) this.rolls[index] = foundry.dice.Roll.create(formula);
            used.add(index);
            const roll = this.rolls[index];
            if (this._root) roll._root = this._root;
            return roll;
        }

        #getValue(roll) {
            roll.propagateFlavor(this.flavor);
            const {product} = roll;
            if (typeof product !== "string") return product;
            const [, json] = product.match(/^ᚖ([^ᚖ]+)ᚖ$/) ?? product.match(/^\$([^$]+)\$$/) ?? [];
            return json ? JSON.parse(json) : product;
        }

        #finish(result, used, options) {
            // Unused arguments are replaced, as their dice would otherwise be displayed without a result
            this.rolls = this.rolls.map((roll, index) => {
                return used.has(index) ? roll : foundry.dice.Roll.create("0").evaluateSync();
            });
            this.result = options.allowStrings ? result : Number(result);
            return this;
        }
    };
}

/**
 * Don't ask for the results of dice that might not be needed when dice are entered manually.
 * Foundry asks for them once they are evaluated.
 */
export function identifyFulfillableTerms(wrapped, ...args) {
    const {FunctionTerm} = CONFIG.Dice.termTypes;
    const previous = FunctionTerm.onlyCertainDice;
    FunctionTerm.onlyCertainDice = true;
    try {
        return wrapped(...args);
    } finally {
        FunctionTerm.onlyCertainDice = previous;
    }
}
