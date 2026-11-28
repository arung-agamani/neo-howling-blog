import {
    Archive,
    AudioFile,
    Description,
    Image as ImageIcon,
    InsertDriveFile,
    VideoFile,
} from "@mui/icons-material";
import type { MediaType } from "@/types/media";

/**
 * MUI icon component for a media type. v1 presentation only.
 */
export const getFileIcon = (type: MediaType) => {
    switch (type) {
        case "Image":
            return ImageIcon;
        case "Video":
            return VideoFile;
        case "Audio":
            return AudioFile;
        case "Document":
            return Description;
        case "Archive":
            return Archive;
        default:
            return InsertDriveFile;
    }
};

/**
 * MUI chip color for a media type. v1 presentation only.
 */
export const getMediaTypeColor = (
    type: MediaType,
): "primary" | "secondary" | "success" | "warning" | "error" | "info" => {
    switch (type) {
        case "Image":
            return "primary";
        case "Video":
            return "secondary";
        case "Audio":
            return "success";
        case "Document":
            return "warning";
        case "Archive":
            return "info";
        default:
            return "info";
    }
};
