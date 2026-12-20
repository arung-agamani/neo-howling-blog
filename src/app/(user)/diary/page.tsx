import { Metadata } from "next";
import PersonalityHome from "../PersonalityHome";
import SimpleDiary from "@/components/site/SimpleDiary";
import { parsePageParam } from "@/components/site/SimplePager";
import { getSiteMode } from "@/lib/siteMode.server";

export const metadata: Metadata = {
    title: "Diary · Howling Blog",
    description: "Diary entries from Howling Blog.",
};

// Lists diary entries without the "Show Diary Entries" toggle: a paginated
// list in the simple layout, the home-style feed in the personality layout.
export default async function DiaryPage({
    searchParams,
}: {
    searchParams: Promise<{ page?: string }>;
}) {
    const [{ page }, mode] = await Promise.all([searchParams, getSiteMode()]);
    return mode === "simple" ? (
        <SimpleDiary page={parsePageParam(page)} />
    ) : (
        <PersonalityHome diary />
    );
}
