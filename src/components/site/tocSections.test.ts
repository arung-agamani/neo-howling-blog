import { buildSections } from "./tocSections";

describe("buildSections", () => {
    it("keeps the top two heading levels and indents the lower one", () => {
        const sections = buildSections([
            { level: 3, text: "Intro" },
            { level: 4, text: "Detail" },
            { level: 5, text: "Too deep" },
            { level: 3, text: "Outro" },
        ]);
        expect(sections.map((s) => [s.text, s.depth])).toEqual([
            ["Intro", 0],
            ["Detail", 1],
            ["Outro", 0],
        ]);
    });

    it("gives duplicate and non-Latin titles distinct ids", () => {
        const ids = buildSections([
            { level: 2, text: "Notes" },
            { level: 2, text: "Notes" },
            { level: 2, text: "日記" },
        ]).map((s) => s.id);
        expect(new Set(ids).size).toBe(3);
        expect(ids.every((id) => /^[a-z0-9-]+$/.test(id))).toBe(true);
    });

    it("skips empty headings but keeps indexes pointing at the original list", () => {
        const sections = buildSections([
            { level: 2, text: "  " },
            { level: 2, text: "Real" },
        ]);
        expect(sections).toHaveLength(1);
        expect(sections[0].index).toBe(1);
    });

    it("returns nothing for a post without headings", () => {
        expect(buildSections([])).toEqual([]);
    });
});
