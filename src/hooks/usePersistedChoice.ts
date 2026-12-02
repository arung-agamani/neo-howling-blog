import { useCallback, useEffect, useState } from "react";

/**
 * A string choice remembered in localStorage. The stored value is read after
 * mount so server and first client render agree, and anything outside
 * `allowed` is ignored.
 */
export function usePersistedChoice<T extends string>(
    key: string,
    allowed: readonly T[],
    fallback: T,
): [T, (next: T) => void] {
    const [value, setValue] = useState<T>(fallback);

    useEffect(() => {
        try {
            const stored = window.localStorage.getItem(key);
            const match = allowed.find((option) => option === stored);
            if (match) setValue(match);
        } catch {
            // Storage blocked: keep the fallback for this session.
        }
        // `allowed` is a module constant at every call site.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    const update = useCallback(
        (next: T) => {
            setValue(next);
            try {
                window.localStorage.setItem(key, next);
            } catch {
                // Not persisted; the choice still applies for this session.
            }
        },
        [key],
    );

    return [value, update];
}
