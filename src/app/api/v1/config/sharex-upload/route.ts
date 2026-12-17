import { createUploadConfigHandlers } from "@/lib/uploadConfigRoute";

export const dynamic = "force-dynamic";

/** ShareX uploader settings: GET, PUT (partial), DELETE[?field=]. */
export const { GET, PUT, DELETE } = createUploadConfigHandlers("sharex");
