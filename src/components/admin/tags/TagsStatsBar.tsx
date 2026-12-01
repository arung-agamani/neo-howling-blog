import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, Flame, Tag as TagIcon, TagsIcon } from "lucide-react";

interface TagsStatsBarProps {
    total: number;
    active: number;
    orphaned: number;
    topTag?: { name: string; count: number };
    isLoading: boolean;
    onOrphanedClick: () => void;
}

export default function TagsStatsBar({
    total,
    active,
    orphaned,
    topTag,
    isLoading,
    onOrphanedClick,
}: TagsStatsBarProps) {
    const cards = [
        {
            label: "Total tags",
            value: total,
            icon: TagIcon,
            tone: "bg-blue-100 text-blue-600",
        },
        {
            label: "Active",
            value: active,
            icon: CheckCircle2,
            tone: "bg-green-100 text-green-600",
        },
        {
            label: "Unused",
            value: orphaned,
            icon: TagsIcon,
            tone: "bg-yellow-100 text-yellow-600",
            onClick: orphaned > 0 ? onOrphanedClick : undefined,
        },
        {
            label: "Most used",
            value: topTag ? `${topTag.name} (${topTag.count})` : "—",
            icon: Flame,
            tone: "bg-red-100 text-red-600",
        },
    ];

    return (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {cards.map(({ label, value, icon: Icon, tone, onClick }) => {
                const body = (
                    <CardContent className="p-4">
                        <div className="flex items-center space-x-2">
                            <div className={`rounded-lg p-2 ${tone}`}>
                                <Icon className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-sm font-medium">{label}</p>
                                <p className="truncate text-2xl font-bold tabular-nums">
                                    {isLoading ? "—" : value}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                );
                return onClick ? (
                    <Card key={label} className="transition-colors hover:bg-accent">
                        <button
                            type="button"
                            onClick={onClick}
                            className="w-full text-left"
                            title="Show unused tags"
                        >
                            {body}
                        </button>
                    </Card>
                ) : (
                    <Card key={label}>{body}</Card>
                );
            })}
        </div>
    );
}
