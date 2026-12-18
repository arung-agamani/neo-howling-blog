"use client";

import React, { useState } from "react";
import { AlertCircle, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCurrentUser, useIsAdmin } from "@/hooks/api/useAuth";
import {
    useApiKeys,
    type ApiKey,
    type CreatedApiKey,
} from "@/hooks/api/useApiKeys";
import ApiKeysSummary from "@/components/admin/api-keys/ApiKeysSummary";
import ApiKeysTable from "@/components/admin/api-keys/ApiKeysTable";
import CreateApiKeyDialog from "@/components/admin/api-keys/CreateApiKeyDialog";
import EditApiKeyDialog from "@/components/admin/api-keys/EditApiKeyDialog";
import NewKeyDisplay from "@/components/admin/api-keys/NewKeyDisplay";
import RevokeKeyDialog from "@/components/admin/api-keys/RevokeKeyDialog";
import ApiKeyDetailSheet from "@/components/admin/api-keys/ApiKeyDetailSheet";

export default function ApiKeysPage() {
    const isAdmin = useIsAdmin();
    const { data: currentUser } = useCurrentUser();
    const [view, setView] = useState<"mine" | "all">("mine");
    const showAll = isAdmin && view === "all";
    const { data: keys, isLoading, error, refetch } = useApiKeys({
        all: showAll,
    });

    const [createOpen, setCreateOpen] = useState(false);
    const [created, setCreated] = useState<CreatedApiKey | null>(null);
    const [editing, setEditing] = useState<ApiKey | null>(null);
    const [revoking, setRevoking] = useState<ApiKey | null>(null);
    const [detailId, setDetailId] = useState<string | null>(null);

    return (
        <div className="flex-1 space-y-6 p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold">API Keys</h1>
                    <p className="text-muted-foreground">
                        Permission-scoped keys for integrations such as ShareX
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    {isAdmin && (
                        <Tabs
                            value={view}
                            onValueChange={(v) =>
                                setView(v === "all" ? "all" : "mine")
                            }
                        >
                            <TabsList>
                                <TabsTrigger value="mine">My keys</TabsTrigger>
                                <TabsTrigger value="all">All keys</TabsTrigger>
                            </TabsList>
                        </Tabs>
                    )}
                    <Button onClick={() => setCreateOpen(true)}>
                        <Plus className="mr-2 h-4 w-4" />
                        Create key
                    </Button>
                </div>
            </div>

            {isLoading ? (
                <div className="space-y-4">
                    <Skeleton className="h-20 w-full" />
                    <Skeleton className="h-64 w-full" />
                </div>
            ) : error ? (
                <Card>
                    <CardContent className="flex items-center justify-between p-6">
                        <div className="flex items-center gap-3">
                            <AlertCircle className="h-6 w-6 text-red-600" />
                            <div>
                                <h3 className="font-semibold text-red-800">
                                    Failed to load API keys
                                </h3>
                                <p className="text-sm text-red-600">
                                    {error.message}
                                </p>
                            </div>
                        </div>
                        <Button variant="outline" onClick={() => refetch()}>
                            Retry
                        </Button>
                    </CardContent>
                </Card>
            ) : (
                <>
                    <ApiKeysSummary keys={keys ?? []} />
                    <Card>
                        <CardContent className="p-0">
                            {keys && keys.length > 0 ? (
                                <ApiKeysTable
                                    keys={keys}
                                    showOwner={showAll}
                                    currentUserId={currentUser?.id}
                                    onDetails={(k) => setDetailId(k.id)}
                                    onEdit={setEditing}
                                    onRevoke={setRevoking}
                                />
                            ) : (
                                <p className="p-8 text-center text-muted-foreground">
                                    No API keys yet. Create one to get started.
                                </p>
                            )}
                        </CardContent>
                    </Card>
                </>
            )}

            <CreateApiKeyDialog
                open={createOpen}
                onOpenChange={setCreateOpen}
                onCreated={setCreated}
            />
            <NewKeyDisplay created={created} onClose={() => setCreated(null)} />
            <EditApiKeyDialog
                apiKey={editing}
                onOpenChange={(open) => !open && setEditing(null)}
            />
            <RevokeKeyDialog
                apiKey={revoking}
                onOpenChange={(open) => !open && setRevoking(null)}
            />
            <ApiKeyDetailSheet
                keyId={detailId}
                onOpenChange={(open) => !open && setDetailId(null)}
            />
        </div>
    );
}
