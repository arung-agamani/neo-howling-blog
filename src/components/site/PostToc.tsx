"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { TocSection } from "./tocSections";
import { usePostSections } from "./usePostSections";

function TocLinks({
    sections,
    activeId,
    onNavigate,
}: {
    sections: TocSection[];
    activeId: string | null;
    onNavigate?: () => void;
}) {
    return (
        <ul className="border-l">
            {sections.map(({ id, text, depth }) => {
                const active = id === activeId;
                return (
                    <li key={id}>
                        <a
                            href={`#${id}`}
                            onClick={onNavigate}
                            aria-current={active ? "location" : undefined}
                            className={`-ml-px block border-l-2 py-1.5 pr-2 leading-snug transition-colors ${
                                depth === 1 ? "pl-6" : "pl-3"
                            } ${
                                active
                                    ? "border-foreground font-medium text-foreground"
                                    : "border-transparent text-muted-foreground hover:text-foreground"
                            }`}
                        >
                            {text}
                        </a>
                    </li>
                );
            })}
        </ul>
    );
}

/** Narrow screens: a sticky bar naming the current section, opening the full list. */
function TocBar({
    sections,
    activeId,
}: {
    sections: TocSection[];
    activeId: string | null;
}) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const onPointer = (event: PointerEvent) => {
            if (!ref.current?.contains(event.target as Node)) setOpen(false);
        };
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") setOpen(false);
        };
        document.addEventListener("pointerdown", onPointer);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("pointerdown", onPointer);
            document.removeEventListener("keydown", onKey);
        };
    }, [open]);

    const current = sections.find((section) => section.id === activeId);

    return (
        <div
            ref={ref}
            className="simple-mono sticky top-14 z-30 -mx-4 mt-6 border-b bg-background/95 backdrop-blur sm:-mx-6 xl:hidden"
        >
            <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpen((value) => !value)}
                className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm sm:px-6"
            >
                <span className="min-w-0 truncate">
                    <span className="text-muted-foreground">On this page</span>
                    {current && (
                        <>
                            <span className="px-2 text-muted-foreground">·</span>
                            <span className="font-medium">{current.text}</span>
                        </>
                    )}
                </span>
                <ChevronDown
                    className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${
                        open ? "rotate-180" : ""
                    }`}
                />
            </button>
            {open && (
                <nav
                    aria-label="On this page"
                    className="absolute inset-x-0 top-full max-h-[60vh] overflow-y-auto border-b bg-background px-4 py-3 text-sm shadow-lg sm:px-6"
                >
                    <TocLinks
                        sections={sections}
                        activeId={activeId}
                        onNavigate={() => setOpen(false)}
                    />
                </nav>
            )}
        </div>
    );
}

/**
 * Contents for the post body with the given element id: a left rail from
 * `xl` up, a sticky dropdown bar below that. Needs at least two headings.
 */
export default function PostToc({ targetId }: { targetId: string }) {
    const { sections, activeId } = usePostSections(targetId);
    if (sections.length < 2) return null;

    return (
        <>
            <aside
                aria-label="On this page"
                className="absolute inset-y-0 right-full mr-10 hidden w-56 xl:block"
            >
                <nav className="simple-mono sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto text-sm">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        On this page
                    </p>
                    <TocLinks sections={sections} activeId={activeId} />
                </nav>
            </aside>
            <TocBar sections={sections} activeId={activeId} />
        </>
    );
}
