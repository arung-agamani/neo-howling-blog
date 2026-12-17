import { buildSxcu, serializeSxcu, sxcuFilename } from "@/lib/sharex/sxcu";

/** Builds a .sxcu file in the browser and triggers a download. */
export function downloadSxcu(name: string, apiKey?: string) {
    const config = buildSxcu({
        baseUrl: window.location.origin,
        apiKey,
        name,
    });
    const blob = new Blob([serializeSxcu(config)], {
        type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = sxcuFilename(name);
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}
