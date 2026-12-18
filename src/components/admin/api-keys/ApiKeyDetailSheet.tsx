"use client";

import React, { useEffect, useState } from "react";
import { Download } from "lucide-react";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { formatDate, getKeyStatus } from "@/lib/apiKeys/format";
import { hasPermission, summarizeScopes } from "@/lib/apiKeys/permissions";
import { useApiKey } from "@/hooks/api/useApiKeys";
import { downloadSxcu } from "./sxcuDownload";

function methodClass(method: string): string {
    switch (method.toUpperCase()) {
        case "GET":
            return "bg-green-100 text-green-800";
        case "POST":
            return "bg-blue-100 text-blue-800";
        case "DELETE":
            return "bg-red-100 text-red-800";
        case "PUT":
        case "PATCH":
            return "bg-yellow-100 text-yellow-800";
        default:
            return "bg-muted text-muted-foreground";
    }
}

function statusClass(code: number): string {
    if (code >= 200 && code < 300) return "text-green-700";
    if (code >= 400 && code < 500) return "text-yellow-700";
    return "text-red-700";
}

interface ApiKeyDetailSheetProps {
    keyId: string | null;
    onOpenChange: (open: boolean) => void;
}

export default function ApiKeyDetailSheet({
    keyId,
    onOpenChange,
}: ApiKeyDetailSheetProps) {
    // Cursors of the pages visited so far; the last one is the page shown.
    const [cursors, setCursors] = useState<(string | null)[]>([null]);
    useEffect(() => setCursors([null]), [keyId]);
    const page = cursors.length;
    const { data, isLoading, isError, error } = useApiKey(
        keyId,
        cursors[cursors.length - 1],
    );
    const apiKey = data?.key;
    const pagination = data?.pagination;

    return (
        <Sheet open={!!keyId} onOpenChange={onOpenChange}>
            <SheetContent className="w-full space-y-4 overflow-y-auto sm:max-w-2xl">
                <SheetHeader>
                    <SheetTitle>{apiKey?.name ?? "API key"}</SheetTitle>
                    <SheetDescription>
                        {apiKey?.description || "Key details and recent usage"}
                    </SheetDescription>
                </SheetHeader>

                {isLoading && <Skeleton className="h-64 w-full" />}
                {isError && (
                    <p className="text-sm text-destructive">
                        {error instanceof Error
                            ? error.message
                            : "Failed to load key"}
                    </p>
                )}

                {apiKey && (
                    <>
                        <dl className="grid grid-cols-2 gap-3 text-sm">
                            <div>
                                <dt className="text-muted-foreground">Prefix</dt>
                                <dd className="font-mono">{apiKey.keyPrefix}…</dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground">Status</dt>
                                <dd className="capitalize">
                                    {getKeyStatus(apiKey)}
                                </dd>
                            </div>
                            {apiKey.user && (
                                <div>
                                    <dt className="text-muted-foreground">
                                        Owner
                                    </dt>
                                    <dd>{apiKey.user.username}</dd>
                                </div>
                            )}
                            <div>
                                <dt className="text-muted-foreground">Created</dt>
                                <dd>{formatDate(apiKey.createdAt)}</dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground">
                                    Last used
                                </dt>
                                <dd>{formatDate(apiKey.lastUsedAt)}</dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground">Expires</dt>
                                <dd>
                                    {apiKey.expiresAt
                                        ? formatDate(apiKey.expiresAt)
                                        : "Never"}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground">
                                    Total requests
                                </dt>
                                <dd>{apiKey.usageCount}</dd>
                            </div>
                            {apiKey.revokedAt && (
                                <div>
                                    <dt className="text-muted-foreground">
                                        Revoked
                                    </dt>
                                    <dd>{formatDate(apiKey.revokedAt)}</dd>
                                </div>
                            )}
                        </dl>

                        <div className="space-y-2">
                            <h3 className="text-sm font-medium">Permissions</h3>
                            <div className="flex flex-wrap gap-1">
                                {summarizeScopes(apiKey.scopes).map((label) => (
                                    <Badge key={label} variant="outline">
                                        {label}
                                    </Badge>
                                ))}
                            </div>
                        </div>

                        {hasPermission(apiKey.scopes, "sharex:upload") && (
                            <div className="space-y-1">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => downloadSxcu(apiKey.name)}
                                >
                                    <Download className="mr-2 h-4 w-4" />
                                    Download .sxcu template
                                </Button>
                                <p className="text-xs text-muted-foreground">
                                    The key is not retrievable; paste it into the
                                    Authorization header after importing.
                                </p>
                            </div>
                        )}

                        <div className="space-y-2">
                            <h3 className="text-sm font-medium">Usage log</h3>
                            {apiKey.usageLogs.length === 0 ? (
                                <p className="text-sm text-muted-foreground">
                                    No requests recorded yet.
                                </p>
                            ) : (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Time</TableHead>
                                            <TableHead>Method</TableHead>
                                            <TableHead>Endpoint</TableHead>
                                            <TableHead>Status</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {apiKey.usageLogs.map((log) => (
                                            <TableRow key={log.id}>
                                                <TableCell className="whitespace-nowrap text-xs">
                                                    {formatDate(log.timestamp)}
                                                </TableCell>
                                                <TableCell>
                                                    <span
                                                        className={`rounded px-1.5 py-0.5 text-xs font-medium ${methodClass(log.method)}`}
                                                    >
                                                        {log.method}
                                                    </span>
                                                </TableCell>
                                                <TableCell className="break-all font-mono text-xs">
                                                    {log.endpoint}
                                                </TableCell>
                                                <TableCell
                                                    className={statusClass(
                                                        log.statusCode,
                                                    )}
                                                >
                                                    {log.statusCode}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            )}
                            {pagination && (page > 1 || pagination.hasMore) && (
                                <div className="flex items-center justify-between text-sm">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={page <= 1}
                                        onClick={() =>
                                            setCursors((c) => c.slice(0, -1))
                                        }
                                    >
                                        Newer
                                    </Button>
                                    <span className="text-muted-foreground">
                                        Page {page}
                                    </span>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={!pagination.nextCursor}
                                        onClick={() =>
                                            setCursors((c) => [
                                                ...c,
                                                pagination.nextCursor,
                                            ])
                                        }
                                    >
                                        Older
                                    </Button>
                                </div>
                            )}
                        </div>
                    </>
                )}
            </SheetContent>
        </Sheet>
    );
}
