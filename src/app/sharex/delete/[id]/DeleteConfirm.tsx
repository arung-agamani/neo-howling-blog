"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export default function DeleteConfirm({
    id,
    token,
}: {
    id: string;
    token: string;
}) {
    const [state, setState] = useState<"idle" | "deleting" | "done" | "error">(
        "idle",
    );

    const confirm = async () => {
        setState("deleting");
        try {
            const res = await fetch(`/api/v2/sharex/delete/${id}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ token }),
            });
            setState(res.ok ? "done" : "error");
        } catch {
            setState("error");
        }
    };

    if (state === "done") {
        return <p className="text-sm">The file was permanently deleted.</p>;
    }

    return (
        <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
                This permanently removes the file and its thumbnails. It cannot
                be undone.
            </p>
            <Button
                variant="destructive"
                onClick={confirm}
                disabled={state === "deleting"}
            >
                {state === "deleting" ? "Deleting…" : "Delete permanently"}
            </Button>
            {state === "error" && (
                <p className="text-sm text-destructive">
                    Could not delete the file. It may already be gone.
                </p>
            )}
        </div>
    );
}
