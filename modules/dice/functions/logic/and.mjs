export default function and(...args) {
    return args.every((arg) => !!arg) ? args[args.length - 1] : 0;
}

and.lazy = function* (...args) {
    let value = 0;
    for (const index of args.keys()) {
        value = yield index;
        if (!value) return 0;
    }
    return value;
};
