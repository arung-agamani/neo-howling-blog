import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { Snippet } from "@/hooks/api/useSnippets";

export default function DeleteSnippetDialog({
    snippet,
    isDeleting,
    onConfirm,
    onCancel,
}: {
    snippet: Snippet | null;
    isDeleting: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}) {
    return (
        <AlertDialog
            open={snippet !== null}
            onOpenChange={(open) => {
                if (!open && !isDeleting) onCancel();
            }}
        >
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>
                        Delete “{snippet?.title}”?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                        The snippet and its public page are removed. This cannot
                        be undone.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={isDeleting}>
                        Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                        disabled={isDeleting}
                        onClick={(event) => {
                            // Keep the dialog open until the request settles.
                            event.preventDefault();
                            onConfirm();
                        }}
                    >
                        {isDeleting ? "Deleting…" : "Delete"}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
