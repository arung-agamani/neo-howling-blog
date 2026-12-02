import { KeyRound, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TYPE_FILTERS, type TypeFilter } from "./configModel";

export function ConfigToolbar({
    search,
    onSearchChange,
    typeFilter,
    onTypeFilterChange,
    onCreate,
}: {
    search: string;
    onSearchChange: (value: string) => void;
    typeFilter: TypeFilter;
    onTypeFilterChange: (value: TypeFilter) => void;
    onCreate: () => void;
}) {
    return (
        <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-56 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                    value={search}
                    onChange={(event) => onSearchChange(event.target.value)}
                    placeholder="Search keys, values, or descriptions"
                    className="pl-9"
                    aria-label="Search configurations"
                />
            </div>
            <div
                role="group"
                aria-label="Filter by type"
                className="flex flex-wrap gap-1"
            >
                {TYPE_FILTERS.map((type) => (
                    <Button
                        key={type}
                        type="button"
                        size="sm"
                        variant={typeFilter === type ? "secondary" : "ghost"}
                        className="h-8 px-2 text-xs capitalize"
                        onClick={() => onTypeFilterChange(type)}
                    >
                        {type}
                    </Button>
                ))}
            </div>
            <Button size="sm" onClick={onCreate}>
                <Plus className="mr-1 h-4 w-4" />
                New configuration
            </Button>
        </div>
    );
}

export function NoConfigs({ onCreate }: { onCreate: () => void }) {
    return (
        <div className="space-y-3 rounded-lg border border-dashed p-8 text-center">
            <KeyRound className="mx-auto h-8 w-8 text-muted-foreground" />
            <div className="space-y-1">
                <p className="text-sm font-medium">No configuration yet</p>
                <p className="text-sm text-muted-foreground">
                    Keys are namespaced with dots, e.g.{" "}
                    <code className="font-mono text-xs">
                        editor.autosave.interval.ms
                    </code>
                    .
                </p>
            </div>
            <Button size="sm" onClick={onCreate}>
                <Plus className="mr-1 h-4 w-4" />
                Create the first configuration
            </Button>
        </div>
    );
}

export function NoMatches({ onClear }: { onClear: () => void }) {
    return (
        <div className="space-y-3 rounded-lg border border-dashed p-8 text-center">
            <p className="text-sm text-muted-foreground">
                No configuration matches your filters.
            </p>
            <Button variant="outline" size="sm" onClick={onClear}>
                Clear filters
            </Button>
        </div>
    );
}
