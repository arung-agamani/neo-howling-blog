import PersonalityHome from "./PersonalityHome";
import SimpleHome from "@/components/site/SimpleHome";
import { parsePageParam } from "@/components/site/SimplePager";
import { getSiteMode } from "@/lib/siteMode.server";

export default async function HomePage({
    searchParams,
}: {
    searchParams: Promise<{ page?: string }>;
}) {
    if ((await getSiteMode()) === "simple") {
        const { page } = await searchParams;
        return <SimpleHome page={parsePageParam(page)} />;
    }
    return <PersonalityHome />;
}
