namespace NodeJS {
    interface ProcessEnv {
        // Required
        DATABASE_URL: string;
        JWT_SECRET: string;
        NEXTAUTH_SECRET: string;
        AWS_ACCESS_KEY_UPLOADER: string;
        AWS_SECRET_KEY_UPLOADER: string;
        BUCKET_NAME: string;
        SITE_NAME: string;
        ANALYTICS_SECRET?: string;
        /** Signs ShareX deletion links. Uploads fail without it. */
        SHAREX_DELETE_SECRET?: string;
        /** Authorizes the daily API key log purge (Vercel Cron sends it). */
        CRON_SECRET?: string;

        // Optional
        SITE_URL?: string;
        ANALYTICS_TZ?: string;
        /** Root prefix of storage keys. Defaults to "akasha". */
        UPLOAD_BASE_PATH?: string;
        /** Public base URL for asset links (server side). */
        CDN_BASE_URL?: string;
        NEXT_PUBLIC_CDN_HOST?: string;
        /** Set to "false" to disable CDN URL rewriting. */
        NEXT_PUBLIC_CDN_ENABLED?: string;
        /** JSON object overriding the editor upload defaults. */
        EDITOR_UPLOAD_DEFAULTS?: string;
        /** JSON object overriding the ShareX upload defaults. */
        SHAREX_UPLOAD_DEFAULTS?: string;
        /** "true" runs the bundle analyzer at build time. */
        ANALYZE?: string;
    }
}
