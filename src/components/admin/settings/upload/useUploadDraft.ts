import { useEffect, useMemo, useRef, useState } from "react";
import type {
    EditorUploadConfig,
    UpdateEditorUploadConfigInput,
} from "@/hooks/api/useEditorUploadConfig";
import {
    FIELD_NAMES,
    validateDraft,
    valuesEqual,
    type FieldName,
    type UploadConfigData,
} from "./uploadSettingsModel";

/**
 * Local edit state for the upload settings form: the draft, fields queued to
 * fall back to their default, validation errors and the diff to send on save.
 */
export function useUploadDraft(data: UploadConfigData | undefined) {
    const [draft, setDraft] = useState<EditorUploadConfig | null>(null);
    // Fields the user asked to fall back to the default; sent as `null` on save.
    const [pendingResets, setPendingResets] = useState<
        Partial<Record<FieldName, true>>
    >({});
    // Bumped on discard so sections remount and drop half-typed inputs.
    const [revision, setRevision] = useState(0);
    const syncedConfigRef = useRef<EditorUploadConfig | null>(null);

    // Re-sync only when the resolved config actually changes, so a re-render
    // or a no-op refetch never clobbers a draft in progress.
    useEffect(() => {
        if (!data) return;
        if (
            syncedConfigRef.current &&
            valuesEqual(syncedConfigRef.current, data.config)
        ) {
            return;
        }
        syncedConfigRef.current = data.config;
        setDraft(data.config);
        setPendingResets({});
    }, [data]);

    const errors = useMemo(
        () => (draft ? validateDraft(draft) : {}),
        [draft],
    );

    const payload = useMemo<UpdateEditorUploadConfigInput>(() => {
        if (!draft || !data) return {};
        const changes: UpdateEditorUploadConfigInput = {};
        const setChange = <K extends FieldName>(
            field: K,
            value: EditorUploadConfig[K] | null,
        ) => {
            changes[field] = value;
        };
        for (const field of FIELD_NAMES) {
            if (pendingResets[field]) {
                setChange(field, null);
            } else if (!valuesEqual(draft[field], data.config[field])) {
                setChange(field, draft[field]);
            }
        }
        return changes;
    }, [draft, data, pendingResets]);

    const setField = <K extends FieldName>(
        field: K,
        value: EditorUploadConfig[K],
    ) => {
        setDraft((current) =>
            current ? { ...current, [field]: value } : current,
        );
        setPendingResets((current) => {
            if (!current[field]) return current;
            const next = { ...current };
            delete next[field];
            return next;
        });
    };

    /** Revert a field to the env-overridable default on the next save. */
    const resetField = (field: FieldName) => {
        if (!data) return;
        setDraft((current) =>
            current ? { ...current, [field]: data.defaults[field] } : current,
        );
        setPendingResets((current) => ({ ...current, [field]: true }));
    };

    const canResetField = (field: FieldName) =>
        data?.sources[field] === "db" && !pendingResets[field];

    const discard = () => {
        if (!data) return;
        setDraft(data.config);
        setPendingResets({});
        setRevision((current) => current + 1);
    };

    /** Adopt the server's response after a save without waiting for a refetch. */
    const adopt = (config: EditorUploadConfig) => {
        setDraft(config);
        setPendingResets({});
    };

    return {
        draft,
        errors,
        payload,
        revision,
        setField,
        resetField,
        canResetField,
        discard,
        adopt,
    };
}
