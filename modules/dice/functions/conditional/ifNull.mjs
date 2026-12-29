import {MISSING_VALUE} from "../../util.mjs";

export default function ifNull(a, b) {
    return isNull(a) ? b : a;
}

ifNull.lazy = function* () {
    const a = yield 0;
    return isNull(a) ? yield 1 : a;
};

function isNull(value) {
    return value === null || value === undefined || value === "null" || value === MISSING_VALUE;
}
