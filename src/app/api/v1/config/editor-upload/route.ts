import { createUploadConfigHandlers } from "@/lib/uploadConfigRoute";

export const dynamic = "force-dynamic";

/** Editor paste/drop upload settings: GET, PUT (partial), DELETE[?field=]. */
export const { GET, PUT, DELETE } = createUploadConfigHandlers("editor");
