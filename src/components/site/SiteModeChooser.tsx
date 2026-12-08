"use client";

import { useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { DEFAULT_SITE_MODE, type SiteMode } from "@/lib/siteMode";
import { useSiteModeSetter } from "./useSiteModeSetter";

const CHOICES: { mode: SiteMode; title: string; blurb: string }[] = [
    {
        mode: "simple",
        title: "Simple",
        blurb: "A clean, fast reading layout. Lightest on data.",
    },
    {
        mode: "personality",
        title: "Full",
        blurb: "The original look, with all the flair and animation.",
    },
];

/**
 * First-visit picker. Closing it any other way keeps the default, so the
 * question is asked once. The choice can be changed later from the site.
 */
export default function SiteModeChooser() {
    const [open, setOpen] = useState(true);
    const setMode = useSiteModeSetter();

    const choose = (mode: SiteMode) => {
        setOpen(false);
        setMode(mode);
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => !next && choose(DEFAULT_SITE_MODE)}
        >
            <DialogContent className="max-w-xl">
                <DialogHeader>
                    <DialogTitle>How would you like to read?</DialogTitle>
                    <DialogDescription>
                        Pick a layout. You can switch any time from the site.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-3 sm:grid-cols-2">
                    {CHOICES.map(({ mode, title, blurb }) => (
                        <button
                            key={mode}
                            type="button"
                            onClick={() => choose(mode)}
                            className="rounded-lg border p-4 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            <span className="block font-semibold">{title}</span>
                            <span className="mt-1 block text-sm text-muted-foreground">
                                {blurb}
                            </span>
                        </button>
                    ))}
                </div>
            </DialogContent>
        </Dialog>
    );
}
