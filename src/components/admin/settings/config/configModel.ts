import type { Config, ConfigType } from "@/hooks/api/useConfig";
import {
    CONFIG_TYPES,
    normalizeConfigType,
    validateConfigValue,
} from "../ConfigValueEditor";

const KEY_PATTERN = /^[a-z0-9]+([._-][a-z0-9]+)*$/;
export const MAX_KEY_LENGTH = 128;
export const MAX_DESCRIPTION_LENGTH = 500;

export const TYPE_FILTERS = ["all", ...CONFIG_TYPES] as const;
export type TypeFilter = (typeof TYPE_FILTERS)[number];

export interface ConfigFormState {
    key: string;
    type: ConfigType;
    value: string;
    description: string;
}

export const EMPTY_FORM: ConfigFormState = {
    key: "",
    type: "string",
    value: "",
    description: "",
};

export interface ConfigGroup {
    namespace: string;
    items: Config[];
}

export function formFromConfig(config: Config): ConfigFormState {
    return {
        key: config.key,
        type: normalizeConfigType(config.type),
        value: config.value,
        description: config.description ?? "",
    };
}

/**
 * Group keys by their leading segment (`editor.upload.folder` → `editor`).
 * Coarse enough to stay useful at this config scale; the full path is still
 * shown in each row.
 */
function namespaceOf(key: string): string {
    return key.includes(".") ? key.split(".")[0] : "";
}

export function leafOf(key: string, namespace: string): string {
    return namespace ? key.slice(namespace.length + 1) : key;
}

export function valuePreview(config: Config): string {
    const type = normalizeConfigType(config.type);
    if (type === "boolean") return config.value === "true" ? "true" : "false";
    if (type === "json") {
        try {
            return JSON.stringify(JSON.parse(config.value));
        } catch {
            return "Invalid JSON";
        }
    }
    return config.value.replace(/\s+/g, " ").trim() || "—";
}

export function filterConfigs(
    configs: Config[],
    search: string,
    typeFilter: TypeFilter,
): Config[] {
    const query = search.trim().toLowerCase();
    return configs.filter((config) => {
        const type = normalizeConfigType(config.type);
        if (typeFilter !== "all" && type !== typeFilter) return false;
        if (!query) return true;
        return (
            config.key.toLowerCase().includes(query) ||
            config.value.toLowerCase().includes(query) ||
            (config.description ?? "").toLowerCase().includes(query)
        );
    });
}

export function groupConfigs(configs: Config[]): ConfigGroup[] {
    const byNamespace: Record<string, Config[]> = {};
    for (const config of configs) {
        const namespace = namespaceOf(config.key);
        (byNamespace[namespace] ??= []).push(config);
    }
    return Object.entries(byNamespace)
        .map(([namespace, items]) => ({
            namespace,
            items: [...items].sort((a, b) => a.key.localeCompare(b.key)),
        }))
        .sort((a, b) => {
            // "General" (no namespace) first, then alphabetical.
            if (!a.namespace) return -1;
            if (!b.namespace) return 1;
            return a.namespace.localeCompare(b.namespace);
        });
}

export function validateKey(
    rawKey: string,
    configs: Config[],
    editing: Config | null,
): string | undefined {
    const key = rawKey.trim();
    if (!key) return "Key is required.";
    if (key.length > MAX_KEY_LENGTH) {
        return `Key must be at most ${MAX_KEY_LENGTH} characters.`;
    }
    if (!KEY_PATTERN.test(key)) {
        return "Use lowercase letters, digits, and single dots, dashes, or underscores (e.g. editor.autosave.interval.ms).";
    }
    const duplicate = configs.some(
        (config) =>
            config.key === key && (!editing || config.id !== editing.id),
    );
    return duplicate
        ? "A configuration with this key already exists."
        : undefined;
}

/** Booleans are switch-driven, so invalid text is replaced when switching to one. */
export function valueForType(type: ConfigType, current: string): string {
    return type === "boolean" && validateConfigValue("boolean", current)
        ? "true"
        : current;
}

export function errorMessage(error: unknown): string | undefined {
    return error instanceof Error ? error.message : undefined;
}
