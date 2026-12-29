export default function lookup(index, ...args) {
    return args[index] ?? args[0] ?? null;
}

lookup.lazy = function* (_index, ...args) {
    const index = Number(yield 0);
    if (!args.length) return null;
    return yield index in args ? index + 1 : 1;
};
