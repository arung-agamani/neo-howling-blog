"use client";

import { useEffect, useState } from "react";
import { cn } from "@/utils/index";

interface ProfileAvatarProps {
    src?: string | null;
    name: string;
    className?: string;
}

/** Round avatar that falls back to the name's initial when there is no usable image. */
export function ProfileAvatar({ src, name, className }: ProfileAvatarProps) {
    const [failed, setFailed] = useState(false);

    // A different URL deserves a fresh attempt at loading.
    useEffect(() => {
        setFailed(false);
    }, [src]);

    const showImage = Boolean(src) && !failed;

    return (
        <div
            className={cn(
                "flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-blue-500 to-purple-600 font-semibold text-white",
                className,
            )}
        >
            {showImage ? (
                <img
                    src={src ?? undefined}
                    alt={`${name}'s avatar`}
                    onError={() => setFailed(true)}
                    className="h-full w-full object-cover"
                />
            ) : (
                name.charAt(0).toUpperCase()
            )}
        </div>
    );
}

export default ProfileAvatar;
