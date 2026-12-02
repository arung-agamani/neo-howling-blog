import { Undo2 } from "lucide-react";
import { Label } from "@/components/ui/label";

export const selectClass =
    "h-9 rounded-md border border-input bg-background px-2 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring";

export function SectionHeading({
    title,
    description,
}: {
    title: string;
    description: string;
}) {
    return (
        <div className="mb-4 space-y-1">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {title}
            </h3>
            <p className="text-sm text-muted-foreground">{description}</p>
        </div>
    );
}

export function Field({
    label,
    htmlFor,
    hint,
    error,
    showReset,
    resetHint,
    onReset,
    children,
}: {
    label: string;
    htmlFor?: string;
    hint?: string;
    error?: string;
    showReset?: boolean;
    resetHint?: string;
    onReset?: () => void;
    children: React.ReactNode;
}) {
    return (
        <div className="space-y-2">
            <div className="flex items-center gap-2">
                <Label htmlFor={htmlFor}>{label}</Label>
                {showReset && (
                    <button
                        type="button"
                        onClick={onReset}
                        title={resetHint}
                        className="ml-auto inline-flex items-center gap-1 rounded px-1 text-xs text-muted-foreground hover:text-foreground"
                    >
                        <Undo2 className="h-3 w-3" />
                        Reset
                    </button>
                )}
            </div>
            {children}
            {error ? (
                <p className="text-xs text-destructive">{error}</p>
            ) : hint ? (
                <p className="text-xs text-muted-foreground">{hint}</p>
            ) : null}
        </div>
    );
}
