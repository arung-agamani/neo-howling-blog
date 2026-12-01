export const TAG_COLOR_OPTIONS = [
    { name: "Red", value: "#ef4444" },
    { name: "Orange", value: "#f97316" },
    { name: "Yellow", value: "#eab308" },
    { name: "Green", value: "#22c55e" },
    { name: "Blue", value: "#3b82f6" },
    { name: "Purple", value: "#a855f7" },
    { name: "Pink", value: "#ec4899" },
    { name: "Gray", value: "#6b7280" },
] as const;

export const STATUS_LABELS = {
    all: "All tags",
    active: "Active",
    orphaned: "Unused",
} as const;

export const SORT_LABELS = {
    count: "Post count",
    name: "Name",
    createdAt: "Newest",
} as const;
