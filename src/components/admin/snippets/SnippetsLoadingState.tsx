import { Skeleton } from "@/components/ui/skeleton";

export default function SnippetsLoadingState() {
    return (
        <div className="space-y-4">
            <Skeleton className="h-16 w-48" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-64 w-full" />
        </div>
    );
}
