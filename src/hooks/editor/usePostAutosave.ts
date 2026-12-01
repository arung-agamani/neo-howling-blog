"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
    DEFAULT_AUTOSAVE_INTERVAL,
    fetchAutosaveConfig,
} from "@/hooks/useAutosave";

export type AutosaveOutcome = "saved" | "skipped" | "failed";

const MAX_BACKOFF_MS = 5 * 60 * 1000;

interface Options {
    /** Editor is loaded and the user may be autosaved. */
    enabled: boolean;
    /** The document differs from what the server holds as the post. */
    dirty: boolean;
    /** Bumped on every edit; lets "nothing new since the last try" be detected. */
    editVersion: number;
    /** A manual save/publish is running. */
    busy: boolean;
    save: (options?: { keepalive?: boolean }) => Promise<AutosaveOutcome>;
}

/**
 * WordPress-style autosave scheduling: the first change after a save starts a
 * fixed-length timer that is NOT reset by further typing, so continuous
 * writing is still saved every interval. Failures retry with exponential
 * backoff; leaving or hiding the page flushes pending changes.
 */
export function usePostAutosave({
    enabled,
    dirty,
    editVersion,
    busy,
    save,
}: Options) {
    const { data: intervalMs = DEFAULT_AUTOSAVE_INTERVAL } = useQuery({
        queryKey: ["config", "autosave-interval"],
        queryFn: fetchAutosaveConfig,
        staleTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
    });

    const [failures, setFailures] = useState(0);
    const [isScheduled, setIsScheduled] = useState(false);
    const [tick, setTick] = useState(0);

    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const attemptedVersionRef = useRef<number | null>(null);
    const latest = useRef({ save, dirty, enabled, busy, editVersion });
    latest.current = { save, dirty, enabled, busy, editVersion };

    useEffect(() => {
        const pending =
            dirty &&
            enabled &&
            !busy &&
            (editVersion !== attemptedVersionRef.current || failures > 0);

        if (!pending) {
            if (timerRef.current) {
                clearTimeout(timerRef.current);
                timerRef.current = null;
                setIsScheduled(false);
            }
            return;
        }
        // Keep a running timer across re-renders: typing must not reset it.
        if (timerRef.current) return;

        const delay =
            failures > 0
                ? Math.min(intervalMs * 2 ** failures, MAX_BACKOFF_MS)
                : intervalMs;
        setIsScheduled(true);
        timerRef.current = setTimeout(async () => {
            timerRef.current = null;
            setIsScheduled(false);
            attemptedVersionRef.current = latest.current.editVersion;
            let outcome: AutosaveOutcome = "failed";
            try {
                outcome = await latest.current.save();
            } catch (error) {
                console.error("Autosave failed:", error);
            }
            setFailures((count) => (outcome === "failed" ? count + 1 : 0));
            setTick((value) => value + 1);
        }, delay);
    }, [dirty, enabled, busy, editVersion, failures, intervalMs, tick]);

    useEffect(
        () => () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        },
        [],
    );

    // Best-effort flush when the tab is hidden or being closed.
    useEffect(() => {
        const flush = () => {
            const state = latest.current;
            if (!state.dirty || !state.enabled || state.busy) return;
            void state.save({ keepalive: true });
        };
        const onVisibility = () => {
            if (document.visibilityState === "hidden") flush();
        };
        document.addEventListener("visibilitychange", onVisibility);
        window.addEventListener("pagehide", flush);
        return () => {
            document.removeEventListener("visibilitychange", onVisibility);
            window.removeEventListener("pagehide", flush);
        };
    }, []);

    return { intervalMs, isScheduled, hasError: failures > 0 };
}
