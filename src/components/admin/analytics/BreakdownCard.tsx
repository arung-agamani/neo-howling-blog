import React from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber } from "./utils";

export interface BreakdownItem {
    label: string;
    value: number;
    /** Makes the label a link. */
    href?: string;
    /** Secondary text under the label. */
    hint?: string;
}

interface BreakdownListProps {
    items: BreakdownItem[];
    emptyText?: string;
    isLoading?: boolean;
}

/** Labelled values with a bar scaled to the largest one. */
export function BreakdownList({
    items,
    emptyText = "No data for this period",
    isLoading = false,
}: BreakdownListProps) {
    if (isLoading) {
        return (
            <div className="space-y-3">
                {[0, 1, 2].map((i) => (
                    <Skeleton key={i} className="h-8 w-full" />
                ))}
            </div>
        );
    }
    if (items.length === 0) {
        return <p className="text-sm text-muted-foreground">{emptyText}</p>;
    }

    const max = Math.max(...items.map((item) => item.value), 1);
    return (
        <ul className="space-y-3">
            {items.map((item) => (
                <li key={`${item.label}|${item.href ?? ""}`}>
                    <div className="flex items-center justify-between gap-2 text-sm">
                        {item.href ? (
                            <Link
                                href={item.href}
                                className="truncate hover:underline"
                                title={item.label}
                            >
                                {item.label}
                            </Link>
                        ) : (
                            <span className="truncate" title={item.label}>
                                {item.label}
                            </span>
                        )}
                        <span className="tabular-nums text-muted-foreground">
                            {formatNumber(item.value)}
                        </span>
                    </div>
                    {item.hint && (
                        <p className="truncate text-xs text-muted-foreground">
                            {item.hint}
                        </p>
                    )}
                    <div className="mt-1 h-1.5 rounded-full bg-muted">
                        <div
                            className="h-1.5 rounded-full bg-primary"
                            style={{ width: `${(item.value / max) * 100}%` }}
                        />
                    </div>
                </li>
            ))}
        </ul>
    );
}

interface BreakdownCardProps extends BreakdownListProps {
    title: string;
}

export default function BreakdownCard({ title, ...list }: BreakdownCardProps) {
    return (
        <Card>
            <CardHeader className="pb-3">
                <CardTitle className="text-base">{title}</CardTitle>
            </CardHeader>
            <CardContent>
                <BreakdownList {...list} />
            </CardContent>
        </Card>
    );
}
