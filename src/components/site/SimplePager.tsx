import Link from "next/link";

export function parsePageParam(value: string | undefined): number {
    const page = Number.parseInt(value ?? "", 10);
    return Number.isFinite(page) && page > 0 ? page : 1;
}

const pagerLink =
    "rounded-md border px-4 py-2 text-sm font-medium transition-colors hover:bg-muted";

/** Newer/older links for a `?page=` list at `basePath`. */
export default function SimplePager({
    page,
    totalPages,
    basePath,
}: {
    page: number;
    totalPages: number;
    basePath: string;
}) {
    if (totalPages <= 1) return null;
    const pageHref = (target: number) =>
        target === 1 ? basePath : `${basePath}?page=${target}`;

    return (
        <nav
            aria-label="Pagination"
            className="flex items-center justify-between"
        >
            {page > 1 ? (
                <Link href={pageHref(page - 1)} className={pagerLink}>
                    ← Newer
                </Link>
            ) : (
                <span />
            )}
            <span className="text-sm text-muted-foreground">
                Page {page} of {totalPages}
            </span>
            {page < totalPages ? (
                <Link href={pageHref(page + 1)} className={pagerLink}>
                    Older →
                </Link>
            ) : (
                <span />
            )}
        </nav>
    );
}
