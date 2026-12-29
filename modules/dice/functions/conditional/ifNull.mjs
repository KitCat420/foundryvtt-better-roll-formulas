import {MISSING_VALUE} from "../../util.mjs";

export default function ifNull(a, b) {
    return isNull(a) ? b : a;
}

function isNull(value) {
    return value === null || value === undefined || value === "null" || value === MISSING_VALUE;
}
