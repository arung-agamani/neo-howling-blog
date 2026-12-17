import React from "react";
import { CheckCircle2, Clock, Ban } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { getKeyStatus, isExpiringSoon } from "@/lib/apiKeys/format";
import type { ApiKey } from "@/hooks/api/useApiKeys";

export default function ApiKeysSummary({ keys }: { keys: ApiKey[] }) {
    let active = 0;
    let expiring = 0;
    let inactive = 0;
    for (const key of keys) {
        const status = getKeyStatus(key);
        if (status === "active") {
            active += 1;
            if (isExpiringSoon(key.expiresAt)) expiring += 1;
        } else {
            inactive += 1;
        }
    }

    const items = [
        { label: "Active", value: active, icon: CheckCircle2 },
        { label: "Expiring within 14 days", value: expiring, icon: Clock },
        { label: "Revoked or expired", value: inactive, icon: Ban },
    ];

    return (
        <div className="grid gap-4 sm:grid-cols-3">
            {items.map(({ label, value, icon: Icon }) => (
                <Card key={label}>
                    <CardContent className="flex items-center justify-between p-4">
                        <div>
                            <p className="text-sm text-muted-foreground">
                                {label}
                            </p>
                            <p className="text-2xl font-bold">{value}</p>
                        </div>
                        <Icon className="h-5 w-5 text-muted-foreground" />
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}
