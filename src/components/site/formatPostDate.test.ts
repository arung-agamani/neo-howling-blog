import { formatPostDate } from "./formatPostDate";

// 23:30 UTC on 1 March is already 2 March in Jakarta (UTC+7).
const LATE_UTC = "2026-03-01T23:30:00.000Z";

describe("formatPostDate", () => {
    it("formats in the requested zone, so the day can differ from UTC", () => {
        expect(formatPostDate(LATE_UTC, { timeZone: "UTC" })).toBe(
            "March 1, 2026",
        );
        expect(formatPostDate(LATE_UTC, { timeZone: "Asia/Jakarta" })).toBe(
            "March 2, 2026",
        );
    });

    it("adds the time of day only when asked", () => {
        const withTime = formatPostDate(LATE_UTC, {
            withTime: true,
            timeZone: "Asia/Jakarta",
        });
        expect(withTime).toContain("6:30");
        expect(formatPostDate(LATE_UTC, { timeZone: "Asia/Jakarta" })).not.toContain(
            "6:30",
        );
    });
});
