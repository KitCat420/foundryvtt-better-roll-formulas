export default function or(...args) {
    const truthyArgs = args.filter((arg) => !!arg);
    return truthyArgs.length > 0 ? truthyArgs[0] : 0;
}

or.lazy = function* (...args) {
    for (const index of args.keys()) {
        const value = yield index;
        if (value) return value;
    }
    return 0;
};
