import React from "react";
import { Eye, Pencil, Ban } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    formatDate,
    getKeyStatus,
    relativeTime,
    type ApiKeyStatus,
} from "@/lib/apiKeys/format";
import { summarizeScopes } from "@/lib/apiKeys/permissions";
import type { ApiKey } from "@/hooks/api/useApiKeys";

const STATUS_BADGE: Record<
    ApiKeyStatus,
    { label: string; variant: "default" | "secondary" | "destructive" }
> = {
    active: { label: "Active", variant: "default" },
    expired: { label: "Expired", variant: "secondary" },
    revoked: { label: "Revoked", variant: "destructive" },
};

interface ApiKeysTableProps {
    keys: ApiKey[];
    showOwner: boolean;
    /** Edit is limited to the signed-in user's own keys. */
    currentUserId?: string;
    onDetails: (key: ApiKey) => void;
    onEdit: (key: ApiKey) => void;
    onRevoke: (key: ApiKey) => void;
}

export default function ApiKeysTable({
    keys,
    showOwner,
    currentUserId,
    onDetails,
    onEdit,
    onRevoke,
}: ApiKeysTableProps) {
    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Name</TableHead>
                    {showOwner && <TableHead>Owner</TableHead>}
                    <TableHead>Permissions</TableHead>
                    <TableHead>Last used</TableHead>
                    <TableHead>Expires</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {keys.map((key) => {
                    const status = getKeyStatus(key);
                    const badge = STATUS_BADGE[status];
                    const manageable = status !== "revoked";
                    // Expired keys are final and others' keys are view/revoke only.
                    const editable =
                        status === "active" &&
                        (!key.user || key.user.id === currentUserId);
                    return (
                        <TableRow key={key.id}>
                            <TableCell>
                                <div className="font-medium">{key.name}</div>
                                <div className="font-mono text-xs text-muted-foreground">
                                    {key.keyPrefix}…
                                </div>
                            </TableCell>
                            {showOwner && (
                                <TableCell>{key.user?.username ?? "—"}</TableCell>
                            )}
                            <TableCell>
                                <div className="flex max-w-xs flex-wrap gap-1">
                                    {summarizeScopes(key.scopes).map((label) => (
                                        <Badge key={label} variant="outline">
                                            {label}
                                        </Badge>
                                    ))}
                                </div>
                            </TableCell>
                            <TableCell title={formatDate(key.lastUsedAt)}>
                                {relativeTime(key.lastUsedAt)}
                            </TableCell>
                            <TableCell>
                                {key.expiresAt
                                    ? new Date(key.expiresAt).toLocaleDateString()
                                    : "Never"}
                            </TableCell>
                            <TableCell>
                                <Badge variant={badge.variant}>
                                    {badge.label}
                                </Badge>
                            </TableCell>
                            <TableCell>
                                <div className="flex justify-end gap-1">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label="View details"
                                        onClick={() => onDetails(key)}
                                    >
                                        <Eye className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label="Edit key"
                                        disabled={!editable}
                                        onClick={() => onEdit(key)}
                                    >
                                        <Pencil className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label="Revoke key"
                                        disabled={!manageable}
                                        onClick={() => onRevoke(key)}
                                    >
                                        <Ban className="h-4 w-4 text-destructive" />
                                    </Button>
                                </div>
                            </TableCell>
                        </TableRow>
                    );
                })}
            </TableBody>
        </Table>
    );
}
