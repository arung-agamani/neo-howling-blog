import {
    passwordChangeSchema,
    profileUpdateSchema,
    toProfileUpdate,
} from "./profileForm";

describe("profileUpdateSchema", () => {
    it("rejects fields a user must not change on their own account", () => {
        expect(profileUpdateSchema.safeParse({ role: "admin" }).success).toBe(
            false,
        );
        expect(
            profileUpdateSchema.safeParse({ email: "a@b.co" }).success,
        ).toBe(false);
    });

    it("accepts a partial update and clearing optional fields", () => {
        const result = profileUpdateSchema.safeParse({
            gender: null,
            birthday: null,
            avatarUrl: "",
        });
        expect(result.success).toBe(true);
    });

    it("only allows http(s) avatar URLs", () => {
        const check = (avatarUrl: string) =>
            profileUpdateSchema.safeParse({ avatarUrl }).success;
        expect(check("https://cdn.example.com/a.png")).toBe(true);
        expect(check("javascript:alert(1)")).toBe(false);
        expect(check("not a url")).toBe(false);
    });

    it("rejects an impossible birthday", () => {
        expect(
            profileUpdateSchema.safeParse({ birthday: "2024-02-31" }).success,
        ).toBe(false);
    });
});

describe("toProfileUpdate", () => {
    it("turns blank gender and birthday into nulls so they can be cleared", () => {
        const update = toProfileUpdate({
            name: "Haru",
            gender: "",
            birthday: "",
            phone: "",
            bio: "",
        });
        expect(update).toMatchObject({ gender: null, birthday: null });
        expect(profileUpdateSchema.safeParse(update).success).toBe(true);
    });
});

describe("passwordChangeSchema", () => {
    const base = {
        currentPassword: "old",
        newPassword: "NewPass@123",
        confirmNewPassword: "NewPass@123",
    };

    it("accepts a valid change", () => {
        expect(passwordChangeSchema.safeParse(base).success).toBe(true);
    });

    it("reports a mismatch on the confirmation field", () => {
        const result = passwordChangeSchema.safeParse({
            ...base,
            confirmNewPassword: "Different1",
        });
        expect(result.success).toBe(false);
        if (!result.success) {
            expect(result.error.issues[0].path).toEqual(["confirmNewPassword"]);
        }
    });

    it("enforces the character set", () => {
        const result = passwordChangeSchema.safeParse({
            ...base,
            newPassword: "bad pass!!",
            confirmNewPassword: "bad pass!!",
        });
        expect(result.success).toBe(false);
    });
});
