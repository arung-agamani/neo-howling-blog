import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function SnippetsErrorState({
    onRetry,
}: {
    onRetry: () => void;
}) {
    return (
        <div className="space-y-3 rounded-lg border border-dashed p-8 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
                Failed to load snippets.
            </p>
            <Button variant="outline" size="sm" onClick={onRetry}>
                Retry
            </Button>
        </div>
    );
}
