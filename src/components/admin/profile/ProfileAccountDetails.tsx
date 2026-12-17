import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { CurrentUser } from "@/hooks/api/useAuth";
import {
    capitalizeRole,
    formatDate,
    getRoleBadgeVariant,
} from "@/components/admin/users/utils";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div className="flex items-center justify-between gap-4 py-2 text-sm">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="min-w-0 truncate text-right font-medium">{children}</dd>
        </div>
    );
}

export function ProfileAccountDetails({ user }: { user: CurrentUser }) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Account</CardTitle>
            </CardHeader>
            <CardContent>
                <dl className="divide-y">
                    <Row label="Username">@{user.username}</Row>
                    <Row label="Email">{user.email ?? "Not provided"}</Row>
                    <Row label="Role">
                        <Badge variant={getRoleBadgeVariant(user.role)}>
                            {capitalizeRole(user.role)}
                        </Badge>
                    </Row>
                    <Row label="Member since">{formatDate(user.dateCreated)}</Row>
                </dl>
            </CardContent>
        </Card>
    );
}
