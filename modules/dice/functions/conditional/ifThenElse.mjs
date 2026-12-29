export default function ifThenElse(condition, a, b) {
    return condition ? a : b;
}

ifThenElse.lazy = function* () {
    return (yield 0) ? yield 1 : yield 2;
};
