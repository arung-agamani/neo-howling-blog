export default function TagChips({
    tags,
    limit,
}: {
    tags: string[];
    limit?: number;
}) {
    const shown = limit ? tags.slice(0, limit) : tags;
    if (shown.length === 0) return null;

    return (
        <ul className="flex flex-wrap gap-2">
            {shown.map((tag) => (
                <li
                    key={tag}
                    className="simple-mono rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground"
                >
                    {tag}
                </li>
            ))}
        </ul>
    );
}
