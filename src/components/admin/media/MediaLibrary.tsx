"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { AlertCircle, ImageOff, Loader2, RefreshCw, Upload } from "lucide-react";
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
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetTitle,
} from "@/components/ui/sheet";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useMediaLibrary } from "@/hooks/media/useMediaLibrary";
import { getAcceptedFileTypes } from "@/lib/media/validation";
import type { MediaLibraryProps } from "@/types/media";
import { MediaBulkBar } from "./MediaBulkBar";
import { MediaDetailPanel } from "./MediaDetailPanel";
import { MediaGrid } from "./MediaGrid";
import { MediaPagination } from "./MediaPagination";
import { MediaTable } from "./MediaTable";
import { MediaToolbar } from "./MediaToolbar";
import { MediaUploadDialog } from "./MediaUploadDialog";
import { MediaUploadProgress } from "./MediaUploadProgress";

const MediaCropDialog = dynamic(() => import("./MediaCropDialog"), {
    ssr: false,
});

const SKELETON_ITEMS = Array.from({ length: 10 }, (_, index) => index);

export function MediaLibrary({
    onSelect,
    selectionMode = "multiple",
    selectLabel,
    selectableTypes,
}: MediaLibraryProps) {
    const media = useMediaLibrary({ onSelect, selectionMode });
    const { toast } = useToast();
    const isDesktop = useMediaQuery("(min-width: 1024px)");
    const fileInputRef = useRef<HTMLInputElement>(null);
    const cropperWasOpenRef = useRef(false);
    const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

    const {
        snackbar,
        setSnackbar,
        selectedItem,
        setSelectedItem,
        uploadDialogState,
        setUploadDialogState,
        cropperDialogState,
        setCropperDialogState,
        dialogState,
        setDialogState,
        loadingState,
        mediaItems,
        selectedItems,
        viewMode,
        filterType,
        setValue,
        setViewMode,
        setCurrentPage,
        handleShowUploadDialog,
    } = media;

    useEffect(() => {
        if (!snackbar.open) return;
        toast({
            title: snackbar.message,
            variant: snackbar.severity === "error" ? "destructive" : "default",
        });
        setSnackbar((current) => ({ ...current, open: false }));
    }, [snackbar.open, snackbar.message, snackbar.severity, toast, setSnackbar]);

    useEffect(() => {
        if (!isDesktop && selectedItem) setMobileDetailOpen(true);
    }, [isDesktop, selectedItem]);

    // The mobile detail sheet must yield to the cropper dialog; otherwise both
    // Radix modals share z-50 and the sheet (mounted later) paints above it.
    useEffect(() => {
        if (!isDesktop) {
            if (cropperDialogState.open) {
                setMobileDetailOpen(false);
            } else if (cropperWasOpenRef.current) {
                setMobileDetailOpen(Boolean(selectedItem));
            }
        }
        cropperWasOpenRef.current = cropperDialogState.open;
    }, [cropperDialogState.open, isDesktop, selectedItem]);

    useEffect(() => {
        setSelectedItem(null);
        setMobileDetailOpen(false);
    }, [filterType, media.searchQuery, media.currentPage, setSelectedItem]);

    const confirmSelection =
        onSelect && selectionMode === "single"
            ? media.handleConfirmSelection
            : undefined;

    const closeDetail = () => {
        setSelectedItem(null);
        setMobileDetailOpen(false);
    };

    const detailPanel = (
        <MediaDetailPanel
            item={selectedItem}
            onClose={closeDetail}
            onUpdate={media.handleUpdateItem}
            onDelete={(permanent) =>
                setDialogState({
                    permanentDelete: permanent ?? false,
                    deleteDialogOpen: true,
                })
            }
            onDownload={media.handleDownloadItem}
            onGenerateVariants={media.handleGenerateVariants}
            onDeleteVariant={media.handleDeleteVariant}
            onCustomCrop={media.handleOpenCropper}
            onResize={media.handleResize}
            onOptimize={media.handleOptimize}
            onConvert={media.handleConvert}
            isProcessing={loadingState.isProcessing}
            onConfirmSelection={confirmSelection}
            confirmLabel={selectLabel}
            confirmDisabledReason={
                selectedItem &&
                selectableTypes &&
                !selectableTypes.includes(selectedItem.type)
                    ? `Only ${selectableTypes
                          .map((type) => type.toLowerCase())
                          .join(", ")} files can be chosen here.`
                    : undefined
            }
        />
    );

    const showInitialLoading =
        loadingState.isLoading && mediaItems.length === 0;

    return (
        <TooltipProvider delayDuration={250}>
            <div
                ref={media.containerRef}
                className="flex h-full min-h-0 flex-col bg-muted/20"
                onDragOver={media.handleDragOver}
                onDrop={media.handleDrop}
            >
                <MediaToolbar
                    register={media.register}
                    totalItems={media.totalItems}
                    isLoading={loadingState.isLoading}
                    filterType={filterType}
                    viewMode={viewMode}
                    onFilterChange={(value) => {
                        setValue("filterType", value);
                        setCurrentPage(1);
                    }}
                    onViewModeChange={setViewMode}
                    onRefresh={() => void media.fetchMedia()}
                    onUploadClick={() => fileInputRef.current?.click()}
                />

                <input
                    key={media.fileInputKey}
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept={getAcceptedFileTypes()}
                    className="hidden"
                    onChange={(event) => {
                        handleShowUploadDialog(event.target.files);
                        event.target.value = "";
                    }}
                />

                <div className="flex min-h-0 flex-1 gap-3 p-3">
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                        {loadingState.isUploading && (
                            <MediaUploadProgress
                                progress={media.uploadProgress}
                            />
                        )}

                        <MediaBulkBar
                            selectedCount={selectedItems.size}
                            visibleCount={mediaItems.length}
                            onSelectAll={media.handleSelectAll}
                            onDelete={() =>
                                setDialogState({
                                    permanentDelete: false,
                                    deleteDialogOpen: true,
                                })
                            }
                            disabled={loadingState.isProcessing}
                        />

                        {media.error && mediaItems.length === 0 ? (
                            <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-6 text-center">
                                <AlertCircle className="h-8 w-8 text-destructive" />
                                <p className="max-w-md text-sm text-muted-foreground">
                                    {media.error}
                                </p>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => void media.fetchMedia()}
                                >
                                    <RefreshCw />
                                    Retry
                                </Button>
                            </div>
                        ) : showInitialLoading ? (
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                                {SKELETON_ITEMS.map((item) => (
                                    <div
                                        key={item}
                                        className="overflow-hidden rounded-lg border"
                                    >
                                        <Skeleton className="aspect-square w-full rounded-none" />
                                        <div className="space-y-1 p-3">
                                            <Skeleton className="h-4 w-3/4" />
                                            <Skeleton className="h-3 w-1/2" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : mediaItems.length === 0 ? (
                            <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-8 text-center">
                                <ImageOff className="h-10 w-10 text-muted-foreground/60" />
                                <div>
                                    <p className="font-medium">No media found</p>
                                    <p className="text-sm text-muted-foreground">
                                        {media.searchQuery || filterType !== "all"
                                            ? "Try adjusting your search or filter."
                                            : "Upload files via the button, drag & drop, or paste."}
                                    </p>
                                </div>
                                <Button
                                    size="sm"
                                    onClick={() =>
                                        fileInputRef.current?.click()
                                    }
                                >
                                    <Upload />
                                    Upload files
                                </Button>
                            </div>
                        ) : (
                            <div className="min-h-0 flex-1 overflow-y-auto">
                                {loadingState.isLoading && (
                                    <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                        Updating results…
                                    </div>
                                )}
                                {viewMode === "grid" ? (
                                    <MediaGrid
                                        items={mediaItems}
                                        selectedItems={selectedItems}
                                        onSelectItem={media.handleSelectItem}
                                        onViewItem={media.handleViewItem}
                                    />
                                ) : (
                                    <MediaTable
                                        items={mediaItems}
                                        selectedItems={selectedItems}
                                        onSelectItem={media.handleSelectItem}
                                        onSelectAll={media.handleSelectAll}
                                        onViewItem={media.handleViewItem}
                                        onDownloadItem={media.handleDownloadItem}
                                    />
                                )}
                            </div>
                        )}

                        <MediaPagination
                            page={media.currentPage}
                            totalPages={media.totalPages}
                            onPageChange={setCurrentPage}
                            disabled={loadingState.isLoading}
                        />
                    </div>

                    {isDesktop && (
                        <aside className="hidden w-[380px] shrink-0 overflow-hidden rounded-lg border bg-background lg:block">
                            {detailPanel}
                        </aside>
                    )}
                </div>

                {!isDesktop && (
                    <Sheet
                        open={mobileDetailOpen && Boolean(selectedItem)}
                        onOpenChange={(open) => {
                            setMobileDetailOpen(open);
                            if (!open) setSelectedItem(null);
                        }}
                    >
                        <SheetContent
                            side="right"
                            className="w-full p-0 sm:max-w-md [&>button]:hidden"
                        >
                            <SheetTitle className="sr-only">
                                Media details
                            </SheetTitle>
                            <SheetDescription className="sr-only">
                                View and edit the selected media item.
                            </SheetDescription>
                            {detailPanel}
                        </SheetContent>
                    </Sheet>
                )}

                {uploadDialogState.open && (
                    <MediaUploadDialog
                        open
                        files={uploadDialogState.files}
                        onConfirm={media.handleFileUpload}
                        onCancel={() =>
                            setUploadDialogState({ open: false, files: [] })
                        }
                    />
                )}

                {cropperDialogState.open && (
                    <MediaCropDialog
                        open={cropperDialogState.open}
                        item={cropperDialogState.mediaItem}
                        onOpenChange={(open) => {
                            if (!open) {
                                setCropperDialogState({
                                    open: false,
                                    mediaItem: null,
                                });
                            }
                        }}
                        onConfirm={media.handleCustomCrop}
                        isProcessing={loadingState.isProcessing}
                    />
                )}

                <AlertDialog
                    open={dialogState.deleteDialogOpen}
                    onOpenChange={(open) =>
                        setDialogState((current) => ({
                            ...current,
                            deleteDialogOpen: open,
                        }))
                    }
                >
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>
                                {dialogState.permanentDelete
                                    ? "Delete permanently?"
                                    : "Move to trash?"}
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                                {selectedItems.size > 0
                                    ? `${selectedItems.size} item${selectedItems.size === 1 ? "" : "s"} will be `
                                    : "This item will be "}
                                {dialogState.permanentDelete
                                    ? "permanently removed, including all files and variants. This cannot be undone."
                                    : "moved to trash and can be restored later."}
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel
                                disabled={loadingState.isProcessing}
                            >
                                Cancel
                            </AlertDialogCancel>
                            <AlertDialogAction
                                className={
                                    dialogState.permanentDelete
                                        ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                        : undefined
                                }
                                disabled={loadingState.isProcessing}
                                onClick={() => void media.handleDeleteSelected()}
                            >
                                {dialogState.permanentDelete
                                    ? "Delete permanently"
                                    : "Move to trash"}
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </TooltipProvider>
    );
}
