import { DEFAULT_POST_SORT, parsePostSort, postOrderBy } from "./postListSort";

describe("parsePostSort", () => {
    it("keeps valid values", () => {
        expect(parsePostSort("title", "asc")).toEqual({
            field: "title",
            order: "asc",
        });
    });

    it("falls back per part for missing or unknown values", () => {
        expect(parsePostSort(null, undefined)).toEqual(DEFAULT_POST_SORT);
        expect(parsePostSort("bogus", "asc")).toEqual({
            field: DEFAULT_POST_SORT.field,
            order: "asc",
        });
        expect(parsePostSort("updated", "sideways")).toEqual({
            field: "updated",
            order: DEFAULT_POST_SORT.order,
        });
    });
});

describe("postOrderBy", () => {
    it("maps to the stored field and adds an id tiebreaker", () => {
        expect(postOrderBy({ field: "updated", order: "desc" })).toEqual([
            { updatedAt: "desc" },
            { id: "desc" },
        ]);
        expect(postOrderBy({ field: "title", order: "asc" })).toEqual([
            { title: "asc" },
            { id: "asc" },
        ]);
    });
});
