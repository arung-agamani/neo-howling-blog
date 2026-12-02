import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { normalizeStorageFolder } from "@/utils/storagePath";
import { Field, SectionHeading } from "./FormPrimitives";
import type { UploadFieldControls } from "./uploadSettingsModel";

const SAMPLE_FILENAME = "1735689600000-example.webp";

function PathPreview({
    basePath,
    folder,
}: {
    basePath: string;
    folder: string;
}) {
    const normalized = normalizeStorageFolder(folder);
    return (
        <div className="mt-2 rounded-md bg-muted px-3 py-2 font-mono text-xs break-all">
            <span className="text-muted-foreground">{basePath}/</span>
            <span
                className={
                    normalized
                        ? "font-medium text-foreground"
                        : "italic text-muted-foreground"
                }
            >
                {normalized || "&lt;year&gt;/&lt;month&gt;"}
            </span>
            <span className="text-muted-foreground">/{SAMPLE_FILENAME}</span>
        </div>
    );
}

export default function DestinationSection({
    controls,
    uploadBasePath,
}: {
    controls: UploadFieldControls;
    uploadBasePath: string;
}) {
    const { draft, defaults, setField, resetField, canResetField } = controls;
    const [tagInput, setTagInput] = useState("");

    const addTag = () => {
        const tag = tagInput.trim();
        if (!tag || draft.tags.includes(tag)) return;
        setField("tags", [...draft.tags, tag]);
        setTagInput("");
    };

    return (
        <section>
            <SectionHeading
                title="Destination"
                description="Where editor uploads are stored and how they are tagged in the Media Library."
            />
            <div className="space-y-5">
                <Field
                    label="Storage folder"
                    htmlFor="upload-folder"
                    showReset={canResetField("folder")}
                    resetHint={`Reset to default (${defaults.folder || "dated path"})`}
                    onReset={() => resetField("folder")}
                    hint="Relative to the storage root. Slashes at either end are trimmed automatically."
                >
                    <div className="flex items-center rounded-md border border-input focus-within:ring-1 focus-within:ring-ring">
                        <span className="select-none border-r px-3 py-2 text-sm text-muted-foreground">
                            {uploadBasePath}/
                        </span>
                        <Input
                            id="upload-folder"
                            value={draft.folder}
                            onChange={(event) =>
                                setField("folder", event.target.value)
                            }
                            placeholder="images/post-inline"
                            className="rounded-none border-0 shadow-none focus-visible:ring-0"
                        />
                    </div>
                    <PathPreview
                        basePath={uploadBasePath}
                        folder={draft.folder}
                    />
                </Field>

                <Field
                    label="Tags"
                    showReset={canResetField("tags")}
                    resetHint={`Reset to default (${defaults.tags.join(", ") || "none"})`}
                    onReset={() => resetField("tags")}
                    hint="Applied to every editor upload and usable as a filter in the Media Library."
                >
                    <div className="flex flex-wrap gap-2">
                        {draft.tags.length === 0 && (
                            <span className="text-xs text-muted-foreground">
                                No tags
                            </span>
                        )}
                        {draft.tags.map((tag) => (
                            <Badge
                                key={tag}
                                variant="secondary"
                                className="gap-1"
                            >
                                {tag}
                                <button
                                    type="button"
                                    aria-label={`Remove tag ${tag}`}
                                    onClick={() =>
                                        setField(
                                            "tags",
                                            draft.tags.filter(
                                                (current) => current !== tag,
                                            ),
                                        )
                                    }
                                >
                                    <Trash2 className="h-3 w-3" />
                                </button>
                            </Badge>
                        ))}
                    </div>
                    <div className="flex gap-2">
                        <Input
                            value={tagInput}
                            onChange={(event) => setTagInput(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                    event.preventDefault();
                                    addTag();
                                }
                            }}
                            placeholder="Add a tag"
                        />
                        <Button
                            type="button"
                            variant="outline"
                            onClick={addTag}
                            disabled={!tagInput.trim()}
                        >
                            Add
                        </Button>
                    </div>
                </Field>
            </div>
        </section>
    );
}
