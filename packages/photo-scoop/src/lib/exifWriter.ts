/**
 * EXIF Data Writing Utility
 * Writes GPS location and date/time metadata to downloaded images
 */

import { invoke } from "@tauri-apps/api/core";
import type { MediaItem } from "../types/facebook";

export interface ExifData {
    // GPS coordinates
    latitude?: number;
    longitude?: number;
    // Location name
    locationName?: string;
    city?: string;
    country?: string;
    // Date/time (ISO 8601 format)
    dateTime?: string;
    // Original date if backdated
    dateTimeOriginal?: string;
    // Description/caption
    description?: string;
    // Artist/creator
    artist?: string;
}

/**
 * Extract EXIF data from a MediaItem
 */
export function extractExifData(media: MediaItem): ExifData {
    const exif: ExifData = {};

    // GPS coordinates from place
    if (media.place?.location?.latitude && media.place?.location?.longitude) {
        exif.latitude = media.place.location.latitude;
        exif.longitude = media.place.location.longitude;
    }

    // Location details
    if (media.place?.name) {
        exif.locationName = media.place.name;
    }
    if (media.place?.location?.city) {
        exif.city = media.place.location.city;
    }
    if (media.place?.location?.country) {
        exif.country = media.place.location.country;
    }

    // Date/time - use backdated time if available, otherwise created_time
    if (media.backdated_time) {
        exif.dateTimeOriginal = media.backdated_time;
        exif.dateTime = media.created_time;
    } else {
        exif.dateTimeOriginal = media.created_time;
        exif.dateTime = media.created_time;
    }

    // Description
    if (media.caption) {
        exif.description = media.caption;
    }

    // Artist (from uploader)
    if (media.from?.name) {
        exif.artist = media.from.name;
    }

    return exif;
}

/**
 * Write EXIF data to an image file using the Rust backend
 */
export async function writeExifToFile(
    filePath: string,
    exifData: ExifData
): Promise<{ success: boolean; error?: string }> {
    try {
        await invoke("write_exif_data", {
            filePath,
            exifData,
        });

        return { success: true };
    } catch (error) {
        console.error(`Failed to write EXIF data to ${filePath}:`, error);
        return {
            success: false,
            error: error instanceof Error ? error.message : String(error),
        };
    }
}

/**
 * Convert FacebookPhoto to MediaItem
 */
export function photoToMediaItem(
    photo: import("../types/facebook").FacebookPhoto
): MediaItem {
    // Get the highest resolution image
    let imageUrl = photo.picture || "";
    if (photo.images && photo.images.length > 0) {
        // Images are typically ordered from highest to lowest resolution
        imageUrl = photo.images[0].source;
    }

    return {
        id: photo.id,
        type: "photo",
        url: imageUrl,
        thumbnailUrl: photo.picture,
        created_time: photo.created_time,
        backdated_time: photo.backdated_time,
        from: photo.from,
        caption: photo.name,
        place: photo.place,
        album: photo.album,
    };
}

/**
 * Convert FacebookVideo to MediaItem
 */
export function videoToMediaItem(
    video: import("../types/facebook").FacebookVideo
): MediaItem {
    return {
        id: video.id,
        type: "video",
        url: video.source || "",
        thumbnailUrl: video.picture,
        created_time: video.created_time,
        backdated_time: video.backdated_time,
        from: video.from,
        caption: video.description || video.title,
        place: video.place,
        duration: video.length,
    };
}
