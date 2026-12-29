import {bindValue} from "../../bindings.mjs";

export default function _let() {
    throw new Error("let needs a name that is not in use yet, a value and a formula, e.g. let(x, 1d20, x + x)");
}

_let.lazy = function* (name, value, body) {
    if (!body || !/^_\w+$/.test(name)) _let();
    const result = yield 1;
    return yield {index: 2, formula: bindValue(body, name, result)};
};
_let.first = 1;
