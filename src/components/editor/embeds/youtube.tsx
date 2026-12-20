"use client";

import { useState } from "react";
import { Youtube } from "lucide-react";
import {
    parseYouTubeUrl,
    youtubeThumbnailUrl,
} from "../youtube/parseYouTubeUrl";
import type { EmbedProvider } from "./types";

type YouTubeEmbedProps = { url: string; videoId: string };

function YouTubePreview({ videoId }: { videoId: string }) {
    const [failed, setFailed] = useState(false);

    return (
        <div className="space-y-1 rounded-md border bg-muted/40 p-3">
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <Youtube className="h-3.5 w-3.5" />
                Preview · {videoId}
            </p>
            {failed ? (
                <p className="text-xs text-muted-foreground">
                    Thumbnail unavailable. The embed can still be inserted.
                </p>
            ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={youtubeThumbnailUrl(videoId)}
                    alt=""
                    onError={() => setFailed(true)}
                    className="aspect-video w-full rounded object-cover"
                />
            )}
        </div>
    );
}

export const youtubeEmbed: EmbedProvider<YouTubeEmbedProps> = {
    type: "youtube",
    title: "YouTube",
    subtext: "Embed a YouTube video",
    aliases: ["youtube", "yt", "video", "embed"],
    icon: Youtube,
    dialog: {
        title: "Embed YouTube video",
        description:
            "Paste a YouTube URL. Only the video ID is stored, so the embed always points at YouTube.",
        inputLabel: "YouTube URL",
        placeholder: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        hint: "Works with watch, youtu.be, shorts, live, and embed links.",
        invalidMessage:
            "That is not a YouTube watch, share, embed, or shorts URL.",
        submitLabel: "Embed video",
    },
    parse(input) {
        const video = parseYouTubeUrl(input);
        return video ? { url: video.watchUrl, videoId: video.videoId } : null;
    },
    renderPreview: ({ videoId }) => (
        <YouTubePreview key={videoId} videoId={videoId} />
    ),
};
