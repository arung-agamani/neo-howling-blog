/**
 * Browser-side safety net. The server holds the real autosave; this copy only
 * covers the gap between server autosaves, failed requests, and a post that
 * has not been created yet. It is removed as soon as the server has the edits.
 */
export interface BackupFields {
    title: string;
    description: string;
    tags: string[];
    bannerUrl?: string;
    blogContent: string;
    blogContentDelta?: string | null;
}

export interface Backup extends BackupFields {
    savedAt: number;
}

const keyFor = (postKey: string) => `post-editor-backup:${postKey}`;

export function writeBackup(postKey: string, fields: BackupFields) {
    try {
        const value: Backup = { ...fields, savedAt: Date.now() };
        localStorage.setItem(keyFor(postKey), JSON.stringify(value));
    } catch {
        // Quota or privacy mode: the server autosave is still the source of truth.
    }
}

export function readBackup(postKey: string): Backup | null {
    try {
        const raw = localStorage.getItem(keyFor(postKey));
        return raw ? (JSON.parse(raw) as Backup) : null;
    } catch {
        return null;
    }
}

export function clearBackup(postKey: string) {
    try {
        localStorage.removeItem(keyFor(postKey));
    } catch {
        // ignore
    }
}
