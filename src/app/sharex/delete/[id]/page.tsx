import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SHAREX_ASSET_TAG, verifyDeleteToken } from "@/lib/sharex/deleteToken";
import { assetService } from "@/services/AssetService";
import DeleteConfirm from "./DeleteConfirm";

export const dynamic = "force-dynamic";

// The token is in the URL: keep the page out of indexes and referrers.
export const metadata: Metadata = {
    title: "Delete file",
    robots: { index: false, follow: false },
    referrer: "no-referrer",
};

/**
 * Landing page of a ShareX deletion URL. Opening it never deletes anything
 * (link previews and prefetching would trigger that); the button does.
 */
export default async function ShareXDeletePage(props: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ token?: string }>;
}) {
    const { id } = await props.params;
    const { token = "" } = await props.searchParams;

    if (!verifyDeleteToken(id, token)) notFound();
    const asset = await assetService.getAssetById(id);
    if (!asset || !asset.tags.includes(SHAREX_ASSET_TAG)) notFound();

    return (
        <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 p-6">
            <h1 className="text-2xl font-semibold">Delete this file?</h1>
            {asset.mimeType.startsWith("image/") && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={asset.url}
                    alt={asset.filename}
                    className="max-h-64 w-full rounded-md border object-contain"
                />
            )}
            <p className="break-all text-sm text-muted-foreground">
                {asset.filename}
            </p>
            <DeleteConfirm id={id} token={token} />
        </main>
    );
}
