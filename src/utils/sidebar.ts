/**
 * Shared between the admin v2 server layout (initial render) and the client
 * sidebar (toggle handler), so the rail width is correct on first paint.
 */
export const SIDEBAR_COOKIE = "admin-sidebar-collapsed";
export const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
