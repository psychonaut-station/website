/**
 * Pairs every item with a React key built from `getKey`, for lists that have no id of their own.
 * Items that produce the same key are numbered in the order they appear, so repeats stay unique.
 */
export function withUniqueKeys<T>(items: readonly T[], getKey: (item: T) => string) {
    const seen = new Map<string, number>();

    return items.map((item) => {
        const base = getKey(item);
        const count = seen.get(base) ?? 0;
        seen.set(base, count + 1);
        return { key: `${base}:${count}`, item };
    });
}
