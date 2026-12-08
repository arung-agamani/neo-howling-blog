"use client";

import { useEffect, useState } from "react";
import { buildSections, type TocSection } from "./tocSections";

/** A heading counts as current once its top passes this distance from the viewport top. */
const READ_LINE_PX = 120;

/**
 * Reads the rendered headings of the element with `targetId`, gives them ids
 * so they can be linked, and tracks which one the reader is currently in.
 */
export function usePostSections(targetId: string): {
    sections: TocSection[];
    activeId: string | null;
} {
    const [sections, setSections] = useState<TocSection[]>([]);
    const [activeId, setActiveId] = useState<string | null>(null);

    useEffect(() => {
        const root = document.getElementById(targetId);
        if (!root) return;

        const headings = Array.from(
            root.querySelectorAll<HTMLElement>("h1, h2, h3, h4, h5, h6"),
        );
        const found = buildSections(
            headings.map((el) => ({
                level: Number(el.tagName[1]),
                text: el.textContent ?? "",
            })),
        );
        found.forEach(({ index, id }) => {
            headings[index].id = id;
        });
        setSections(found);

        const update = () => {
            const atBottom =
                window.innerHeight + window.scrollY >=
                document.documentElement.scrollHeight - 2;
            let current: string | null = null;
            for (const { index, id } of found) {
                if (headings[index].getBoundingClientRect().top > READ_LINE_PX)
                    break;
                current = id;
            }
            setActiveId(atBottom ? (found.at(-1)?.id ?? current) : current);
        };

        update();
        window.addEventListener("scroll", update, { passive: true });
        window.addEventListener("resize", update);
        return () => {
            window.removeEventListener("scroll", update);
            window.removeEventListener("resize", update);
        };
    }, [targetId]);

    return { sections, activeId };
}
