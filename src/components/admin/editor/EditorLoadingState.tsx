"use client";

import { Loader2 } from "lucide-react";

export function EditorLoadingState() {
    return (
        <div className="flex min-h-[60vh] items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin" />
        </div>
    );
}

export default EditorLoadingState;
