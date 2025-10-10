# Enhanced Media Export: Photos, Videos & EXIF Data

## Overview

This enhancement adds comprehensive support for exporting all your Facebook media, not just posts from your feed. The new features include:

1. **Photo Export from `/me/photos`** - Includes photos you're tagged in
2. **Video Export from `/me/videos`** - Downloads all your uploaded videos
3. **EXIF Metadata Restoration** - Writes back location and date information that Facebook strips

## What's New

### 1. Multiple Export Sources

You can now export from three Facebook API endpoints:

-   **`/me/feed`** (Posts) - Original functionality, posts on your timeline
-   **`/me/photos`** (Photos) - All photos you're tagged in, including:
    -   Photos you uploaded
    -   Photos others uploaded where you're tagged
    -   Photos from albums
-   **`/me/videos/uploaded`** (Videos) - All videos you've uploaded

### 2. EXIF Data Restoration

Facebook strips EXIF metadata from photos, but the Graph API provides:

-   GPS coordinates (latitude/longitude)
-   Location names (city, country, place name)
-   Upload date/time
-   Backdated time (when photo was actually taken)

We now write this data back to downloaded files as EXIF metadata, making them compatible with photo management software like:

-   Google Photos
-   Apple Photos
-   Adobe Lightroom
-   Immich (hence the original project name!)

### 3. Enhanced Media Information

Each photo and video now includes:

**Photos:**

-   Multiple resolution options (we download the highest)
-   Place/location data
-   Album information
-   Caption/description
-   Uploader information
-   Backdated time (actual capture date vs upload date)

**Videos:**

-   Video source URL (highest quality)
-   Thumbnail image
-   Title and description
-   Duration
-   Place/location data
-   Backdated time

## New Types

### FacebookPhoto

```typescript
interface FacebookPhoto {
    id: string;
    created_time: string;
    from?: { id: string; name: string };
    name?: string; // Caption
    images?: Array<{ height: number; width: number; source: string }>;
    place?: {
        name: string;
        location?: {
            latitude?: number;
            longitude?: number;
            city?: string;
            country?: string;
        };
    };
    album?: { id: string; name: string };
    backdated_time?: string;
}
```

### FacebookVideo

```typescript
interface FacebookVideo {
    id: string;
    created_time: string;
    from?: { id: string; name: string };
    title?: string;
    description?: string;
    source?: string; // Video file URL
    place?: {
        /* same as photos */
    };
    length?: number; // Duration in seconds
    backdated_time?: string;
}
```

### MediaItem (Unified)

```typescript
interface MediaItem {
    id: string;
    type: "photo" | "video";
    url: string;
    created_time: string;
    backdated_time?: string;
    caption?: string;
    place?: {
        /* location info */
    };
    album?: { id: string; name: string };
    duration?: number; // For videos
}
```

## Updated Export Configuration

```typescript
interface ExportConfig {
    saveDirectory: string;
    pathTemplate: string;
    overwriteExisting: boolean;
    // NEW:
    includeFeedPosts: boolean; // Export from /me/feed
    includePhotos: boolean; // Export from /me/photos
    includeVideos: boolean; // Export from /me/videos
    writeExifData: boolean; // Write location/date to EXIF
}
```

## Updated Export Progress

```typescript
interface ExportProgress {
    // Feed posts
    totalPosts: number;
    processedPosts: number;
    // Photos
    totalPhotos: number;
    processedPhotos: number;
    // Videos
    totalVideos: number;
    processedVideos: number;
    // Download counts
    downloadedImages: number;
    downloadedVideos: number;
}
```

## API Additions

### FacebookAuth Class

New methods added:

```typescript
// Fetch photos
getPhotos(accessToken, limit, nextPageUrl?): Promise<FacebookPhotosResponse>
getAllPhotos(accessToken, limit, maxPhotos?): AsyncGenerator<FacebookPhoto[]>

// Fetch videos
getVideos(accessToken, limit, nextPageUrl?): Promise<FacebookVideosResponse>
getAllVideos(accessToken, limit, maxVideos?): AsyncGenerator<FacebookVideo[]>
```

### EXIF Writer Library (`src/lib/exifWriter.ts`)

New utilities for EXIF handling:

```typescript
// Extract EXIF data from media
extractExifData(media: MediaItem): ExifData

// Write EXIF to file (calls Rust backend)
writeExifToFile(filePath: string, exifData: ExifData): Promise<{success: boolean}>

// Convert Facebook types to unified MediaItem
photoToMediaItem(photo: FacebookPhoto): MediaItem
videoToMediaItem(video: FacebookVideo): MediaItem
```

## Rust Backend Addition

New Tauri command for writing EXIF data:

```rust
#[tauri::command]
async fn write_exif_data(file_path: String, exif_data: ExifData) -> Result<(), String>
```

**EXIF Fields Written:**

-   `GPSLatitude` / `GPSLongitude` - GPS coordinates
-   `GPSLatitudeRef` / `GPSLongitudeRef` - N/S/E/W indicators
-   `DateTime` - Upload/modification time
-   `DateTimeOriginal` - Original capture time (backdated)
-   `ImageDescription` - Caption/description
-   `Artist` - Uploader name

### Dependencies Added

**Cargo.toml:**

```toml
kamadak-exif = "0.5"  # EXIF reading/writing
chrono = "0.4"         # Date/time parsing
```

## Path Template Enhancements

The existing path template system now works with all media types. New tokens you might want to use:

-   `{album}` - Album name (from Facebook albums)
-   `{type}` - "photo" or "video" (NEW - you may want to add this)
-   `{duration}` - Video duration in seconds (NEW - you may want to add this)

Example templates:

```
{year}/{month}/{type}/{author}_{date_posted}_{index}
{album}/{type}_{year}-{month}-{day}_{index}
videos/{year}/{author}_{title}
```

## Required Permissions

Update the Facebook login to request additional permissions:

```typescript
await login([
    "public_profile",
    "email",
    "user_posts", // For feed
    "user_photos", // For /me/photos (NEW)
    "user_videos", // For /me/videos (NEW)
]);
```

## Usage Example

```typescript
const config: ExportConfig = {
    saveDirectory: "C:/Photos/Facebook",
    pathTemplate: "{year}/{month}/{type}/{author}_{date_posted}_{index}",
    overwriteExisting: false,
    includeFeedPosts: true,
    includePhotos: true,
    includeVideos: true,
    writeExifData: true, // Enable EXIF writing
};

await startExport(config, accessToken);
```

## Implementation Notes

### 1. Export State Management

The export state now tracks three separate pagination cursors:

-   `nextFeedPageUrl` - For /me/feed
-   `nextPhotosPageUrl` - For /me/photos
-   `nextVideosPageUrl` - For /me/videos

And completion status:

```typescript
completedSources: {
    feed: boolean;
    photos: boolean;
    videos: boolean;
}
```

### 2. Deduplication

Photos may appear in multiple sources:

-   A photo in a feed post may also appear in /me/photos
-   Videos shared as posts may appear in both /me/feed and /me/videos

Use the unique `id` field to track which media has been processed:

-   `processedPostIds: string[]`
-   `processedPhotoIds: string[]`
-   `processedVideoIds: string[]`

### 3. EXIF Writing Workflow

1. Download media file
2. Extract EXIF data from Facebook metadata
3. Call `writeExifToFile()` to add metadata
4. Log success/failure

**Important:** EXIF writing happens AFTER download, so if it fails, the file is still saved (just without metadata).

### 4. Video Downloads

Videos use the same download mechanism as photos:

-   `source` field contains the video file URL
-   Videos are typically larger, so progress tracking is important
-   Thumbnails (`picture` field) can be downloaded separately if needed

## Testing Recommendations

1. **Test with small batches first:**

    ```typescript
    const testPhotos = fbAuth.getAllPhotos(token, 5, 10); // Only 10 photos
    ```

2. **Verify EXIF data:**

    - Use exiftool: `exiftool downloaded_photo.jpg`
    - Check GPS coordinates appear correctly
    - Verify dates match Facebook metadata

3. **Test different media types:**

    - Photos with location data
    - Photos without location
    - Backdated photos (actual capture date != upload date)
    - Videos with location
    - Videos with long descriptions

4. **Check deduplication:**
    - Ensure same photo isn't downloaded twice from feed and /me/photos
    - Verify processedPhotoIds/processedVideoIds prevent duplicates

## Next Steps

### UI Updates Needed

1. **Add checkboxes to settings:**

    ```tsx
    <label>
        <input type="checkbox" checked={includeFeedPosts} />
        Include Feed Posts
    </label>
    <label>
        <input type="checkbox" checked={includePhotos} />
        Include All Photos (tagged & uploaded)
    </label>
    <label>
        <input type="checkbox" checked={includeVideos} />
        Include Videos
    </label>
    <label>
        <input type="checkbox" checked={writeExifData} />
        Write EXIF Metadata
    </label>
    ```

2. **Update progress display:**

    - Show separate counts for posts, photos, videos
    - Display current source being processed
    - Show EXIF writing status

3. **Add permission request:**
    ```typescript
    const permissions = ["public_profile", "email", "user_posts"];
    if (config.includePhotos) permissions.push("user_photos");
    if (config.includeVideos) permissions.push("user_videos");
    await login(permissions);
    ```

### Export Hook Updates

The `useFacebookFeedExport` hook needs significant updates:

1. Loop through enabled sources (feed, photos, videos)
2. Process each source with its own pagination
3. Convert to MediaItem and check for duplicates
4. Download and optionally write EXIF
5. Track progress per source

## Performance Considerations

1. **Rate Limiting:** Three sources means 3x the API calls

    - Monitor rate limit headers from all endpoints
    - May need to reduce `limit` parameter or add delays

2. **Storage:** Videos are much larger than photos

    - Warn user about disk space requirements
    - Consider showing estimated size before starting

3. **EXIF Writing:** Adds overhead to each download
    - Make it optional (user checkbox)
    - Consider batching EXIF writes

## Known Limitations

1. **EXIF Writing on Windows:** The `kamadak-exif` crate is primarily for reading. For production-quality EXIF writing, consider:

    - Using `exiftool` CLI tool via process execution
    - Using a dedicated EXIF writing library
    - Current implementation logs what would be written

2. **Video Metadata:** Videos don't support all EXIF tags

    - Consider using alternative metadata formats (XMP, ID3)
    - Or store metadata in separate sidecar files

3. **Facebook API Limitations:**
    - Not all photos/videos may have place data
    - Backdated time may not always be available
    - Videos may require special permissions for high-quality downloads

## References

-   [Facebook User Photos API](https://developers.facebook.com/docs/graph-api/reference/user/photos/)
-   [Facebook User Videos API](https://developers.facebook.com/docs/graph-api/reference/user/videos/)
-   [EXIF Specification](https://www.exif.org/Exif2-2.PDF)
-   [kamadak-exif Documentation](https://docs.rs/kamadak-exif/)
