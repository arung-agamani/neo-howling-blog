import { AlertTriangle } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { SectionHeading } from "./FormPrimitives";
import type { UploadFieldControls } from "./uploadSettingsModel";

export default function StatusSection({
    controls,
}: {
    controls: UploadFieldControls;
}) {
    const { draft, setField } = controls;

    return (
        <section>
            <SectionHeading
                title="Status"
                description="Controls whether images can be pasted or dropped into the v2 editor. Media Library uploads are unaffected."
            />
            <div className="flex items-start justify-between gap-4 rounded-lg border p-4">
                <div className="space-y-1">
                    <p className="text-sm font-medium">
                        Accept editor image uploads
                    </p>
                    <p className="text-xs text-muted-foreground">
                        When off, the server rejects editor uploads even if the
                        editor still accepts a drop.
                    </p>
                </div>
                <Switch
                    checked={draft.enabled}
                    onCheckedChange={(checked) => setField("enabled", checked)}
                    aria-label="Accept editor image uploads"
                />
            </div>
            {!draft.enabled && (
                <p className="mt-2 flex items-center gap-2 text-xs text-amber-600">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Uploads are disabled. The settings below are kept for when
                    you re-enable them.
                </p>
            )}
        </section>
    );
}
