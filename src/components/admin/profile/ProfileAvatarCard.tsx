"use client";

import { useState } from "react";
import { Image as ImageIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { EditorMediaSheet } from "@/components/admin/editor/EditorMediaSheet";
import { capitalizeRole, getRoleBadgeVariant } from "@/components/admin/users/utils";
import { useUpdateProfile, type CurrentUser } from "@/hooks/api/useAuth";
import { useToast } from "@/hooks/use-toast";
import { avatarUrlSchema } from "@/lib/profileForm";
import { ProfileAvatar } from "./ProfileAvatar";
import { ProfileFormField } from "./ProfileFormField";

const IMAGE_ONLY = ["Image" as const];

export function ProfileAvatarCard({ user }: { user: CurrentUser }) {
    const { toast } = useToast();
    const updateProfile = useUpdateProfile();
    const saved = user.avatarUrl ?? "";
    const [draft, setDraft] = useState(saved);
    const [error, setError] = useState<string>();
    const [libraryOpen, setLibraryOpen] = useState(false);
    const displayName = user.name || user.username;
    const dirty = draft.trim() !== saved;

    const save = async (value: string) => {
        const parsed = avatarUrlSchema.safeParse(value);
        if (!parsed.success) {
            setError(parsed.error.issues[0].message);
            return;
        }
        setError(undefined);
        try {
            await updateProfile.mutateAsync({ avatarUrl: parsed.data });
            setDraft(parsed.data);
            toast({
                title: parsed.data ? "Avatar updated" : "Avatar removed",
            });
        } catch (failure) {
            toast({
                title: "Could not update avatar",
                description:
                    failure instanceof Error ? failure.message : "Unknown error",
                variant: "destructive",
            });
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Avatar</CardTitle>
                <CardDescription>
                    Shown in the sidebar. Paste an image URL or pick one from the
                    media library.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex items-center gap-4">
                    <ProfileAvatar
                        src={draft.trim() || null}
                        name={displayName}
                        className="h-20 w-20 text-3xl"
                    />
                    <div className="min-w-0 space-y-1">
                        <p className="truncate text-lg font-semibold">
                            {displayName}
                        </p>
                        <p className="truncate text-sm text-muted-foreground">
                            @{user.username}
                        </p>
                        <Badge variant={getRoleBadgeVariant(user.role)}>
                            {capitalizeRole(user.role)}
                        </Badge>
                    </div>
                </div>

                <ProfileFormField
                    id="profile-avatar-url"
                    label="Image URL"
                    error={error}
                >
                    <Input
                        id="profile-avatar-url"
                        value={draft}
                        onChange={(event) => {
                            setDraft(event.target.value);
                            setError(undefined);
                        }}
                        placeholder="https://cdn.howlingmoon.dev/…"
                    />
                </ProfileFormField>

                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setLibraryOpen(true)}
                    >
                        <ImageIcon className="mr-1 h-4 w-4" />
                        Choose from library
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        disabled={!dirty || updateProfile.isPending}
                        onClick={() => save(draft)}
                    >
                        {updateProfile.isPending ? "Saving..." : "Save avatar"}
                    </Button>
                    {saved && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={updateProfile.isPending}
                            onClick={() => save("")}
                        >
                            Remove
                        </Button>
                    )}
                </div>
            </CardContent>

            <EditorMediaSheet
                open={libraryOpen}
                onOpenChange={setLibraryOpen}
                onPick={(item) => {
                    setDraft(item.url);
                    setError(undefined);
                }}
                selectLabel="Use as avatar"
                selectableTypes={IMAGE_ONLY}
            />
        </Card>
    );
}
