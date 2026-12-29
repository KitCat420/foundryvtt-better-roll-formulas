export default function _if(condition, a) {
    return condition ? a : 0;
}

_if.lazy = function* () {
    return (yield 0) ? yield 1 : 0;
};
