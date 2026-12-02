import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type {
    PostProcessingOperation,
    PostProcessingType,
} from "@/services/AssetService";
import { SectionHeading, selectClass } from "./FormPrimitives";
import OperationFields from "./OperationFields";
import {
    OPERATION_LABEL,
    createOperation,
    type UploadFieldControls,
} from "./uploadSettingsModel";

const OPERATION_TYPES = Object.keys(OPERATION_LABEL) as PostProcessingType[];

function OperationTypeOptions() {
    return OPERATION_TYPES.map((type) => (
        <option key={type} value={type}>
            {OPERATION_LABEL[type]}
        </option>
    ));
}

export default function ProcessingSection({
    controls,
}: {
    controls: UploadFieldControls;
}) {
    const { draft, errors, setField } = controls;
    const [newOperationType, setNewOperationType] =
        useState<PostProcessingType>("resize");
    const operations = draft.postProcessings;

    const setOperations = (next: PostProcessingOperation[]) =>
        setField("postProcessings", next);

    const replaceAt = (index: number, operation: PostProcessingOperation) => {
        const next = [...operations];
        next[index] = operation;
        setOperations(next);
    };

    const moveOperation = (index: number, direction: -1 | 1) => {
        const target = index + direction;
        if (target < 0 || target >= operations.length) return;
        const next = [...operations];
        [next[index], next[target]] = [next[target], next[index]];
        setOperations(next);
    };

    return (
        <section>
            <SectionHeading
                title="Image processing"
                description="Optional. Operations run in order after the file is uploaded."
            />
            <div className="space-y-3">
                {operations.length === 0 && (
                    <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                        Nothing configured — uploads are stored exactly as sent.
                    </p>
                )}

                {operations.map((operation, index) => (
                    <div
                        key={`${operation.type}-${index}`}
                        className="rounded-lg border p-3"
                    >
                        <div className="flex items-center gap-2">
                            <span className="w-5 text-xs tabular-nums text-muted-foreground">
                                {index + 1}
                            </span>
                            <select
                                className={selectClass}
                                value={operation.type}
                                aria-label={`Operation ${index + 1} type`}
                                onChange={(event) =>
                                    replaceAt(
                                        index,
                                        createOperation(
                                            event.target
                                                .value as PostProcessingType,
                                        ),
                                    )
                                }
                            >
                                <OperationTypeOptions />
                            </select>
                            <div className="ml-auto flex items-center gap-1">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    aria-label="Move operation up"
                                    disabled={index === 0}
                                    onClick={() => moveOperation(index, -1)}
                                >
                                    <ArrowUp className="h-4 w-4" />
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    aria-label="Move operation down"
                                    disabled={index === operations.length - 1}
                                    onClick={() => moveOperation(index, 1)}
                                >
                                    <ArrowDown className="h-4 w-4" />
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    aria-label="Remove operation"
                                    onClick={() =>
                                        setOperations(
                                            operations.filter(
                                                (_, current) =>
                                                    current !== index,
                                            ),
                                        )
                                    }
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                        <div className="mt-3 pl-7">
                            <OperationFields
                                operation={operation}
                                onChange={(next) => replaceAt(index, next)}
                            />
                        </div>
                    </div>
                ))}

                {errors.postProcessings && (
                    <p className="text-xs text-destructive">
                        {errors.postProcessings}
                    </p>
                )}

                <div className="flex items-center gap-2">
                    <select
                        className={selectClass}
                        value={newOperationType}
                        aria-label="Operation to add"
                        onChange={(event) =>
                            setNewOperationType(
                                event.target.value as PostProcessingType,
                            )
                        }
                    >
                        <OperationTypeOptions />
                    </select>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                            setOperations([
                                ...operations,
                                createOperation(newOperationType),
                            ])
                        }
                    >
                        <Plus className="mr-1 h-4 w-4" />
                        Add operation
                    </Button>
                </div>
            </div>
        </section>
    );
}
