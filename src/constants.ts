/**
 * Shared constants for the application
 */

/**
 * AWS S3 bucket base URL for uploaded assets
 */
export const S3_BUCKET_BASE_URL =
    "https://howling-blog-uploads.s3.ap-southeast-1.amazonaws.com";

/**
 * Build the full S3 URL for an uploaded file
 */
export function buildS3Url(
    year: number,
    month: number,
    day: number,
    filename: string,
): string {
    return `${S3_BUCKET_BASE_URL}/${year}/${month}/${day}/${filename}`;
}

/**
 * Height of the app bar/navbar in pixels
 */
export const APP_BAR_HEIGHT = 64;

/**
 * Hard cap for media uploads in bytes. Mirrors the media route's initiate
 * schema; shared so client-side validation and the server agree.
 */
export const MAX_MEDIA_UPLOAD_BYTES = 500 * 1024 * 1024;

/**
 * Largest request body the ShareX uploader accepts. Vercel rejects function
 * request bodies above ~4.5 MB, so the single-request upload stays under it.
 */
export const SHAREX_MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

/**
 * Cache-Control for every media object. Safe because keys are never reused for
 * different bytes: edits and variants are written to content-versioned keys.
 */
export const IMMUTABLE_CACHE_CONTROL = "public, max-age=31536000, immutable";

/** Days of API key usage logs kept before the daily purge removes them. */
export const API_KEY_LOG_RETENTION_DAYS = 90;
