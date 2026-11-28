import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Media Library | Howling Admin",
    description:
        "Upload, browse, organise, and process images, video, audio, and documents",
};

export default function MediaLibraryLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
