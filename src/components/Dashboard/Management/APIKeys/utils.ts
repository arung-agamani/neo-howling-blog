// ── Scope Definitions ──────────────────────────────────────────

export const AVAILABLE_SCOPES: Record<string, string> = {
    "assets:read": "Read/list assets and files",
    "assets:write": "Upload new assets",
    "assets:delete": "Delete assets",
    "assets:*": "Full access to assets",
};

export {
    formatDate,
    relativeTime,
    isExpired,
    methodColor,
    statusColor,
    getExpirationDate,
    type ExpirationPreset,
} from "@/lib/apiKeys/format";
