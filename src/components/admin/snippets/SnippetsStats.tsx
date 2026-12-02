import { Card, CardContent } from "@/components/ui/card";

export default function SnippetsStats({
    total,
    shown,
}: {
    total: number;
    shown: number;
}) {
    return (
        <Card>
            <CardContent className="flex items-baseline gap-2 p-4">
                <span className="text-3xl font-semibold tabular-nums">
                    {total}
                </span>
                <span className="text-sm text-muted-foreground">
                    {total === 1 ? "snippet" : "snippets"}
                    {shown !== total && ` · ${shown} shown`}
                </span>
            </CardContent>
        </Card>
    );
}
