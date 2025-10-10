# Bug Fix Summary: Image Download Path Template Issue

## Problem

Images were being downloaded but not appearing in the expected location. The user reported that after running the export, the system indicated images were downloaded successfully, but they couldn't find them.

## Root Cause

The `processPost` function in `useFacebookFeedExport.ts` was calling `downloadImage()` with only the base save directory, not using the path template system to generate the full destination path with the configured naming pattern.

**Before (Buggy Code):**

```typescript
const result = await downloadImage(
    imageUrl,
    updatedState.config.saveDirectory // ❌ Just the base directory
);
```

This caused all images to be saved directly in the root save directory without proper organization or naming.

## Solution

### 1. **Fixed Path Generation**

Modified the download loop to properly use the `generateFilePath()` function from `pathTemplate.ts`:

```typescript
// Generate the full destination path using the template
const destinationPath = generateFilePath(
    updatedState.config.saveDirectory,
    updatedState.config.pathTemplate,
    post,
    imageUrl,
    i
);

console.log(`Downloading to: ${destinationPath}`);

const result = await downloadImage(imageUrl, destinationPath);
```

**Key Changes:**

-   ✅ Import `generateFilePath` from `../lib/pathTemplate`
-   ✅ Changed loop index to track image index (`i`) for the `{index}` token
-   ✅ Generate full destination path before downloading
-   ✅ Added logging to show where files are being saved
-   ✅ Added success logging to show the actual saved path

### 2. **Added "Open Folder" Feature**

To help users find their downloaded images, added a button to open the export folder:

**Frontend Changes:**

-   Added `openExportFolder()` function to the hook
-   Added "Open Folder" button to the UI (appears when export directory is set)
-   Button is disabled during active export
-   Added proper error handling and user feedback

**Backend Changes:**

-   Added `open_folder` Rust command using the Tauri opener plugin
-   Registered the command in the invoke handler

**UI Appearance:**

```tsx
<button
    onClick={openExportFolder}
    className='export-btn open-folder'
    disabled={isExporting}
>
    📂 Open Export Folder
</button>
```

## Path Template System

The path template system supports these tokens for organizing downloaded images:

-   `{author}` - Post author's name
-   `{date_posted}` - Date the post was created
-   `{year}` - Year from post date
-   `{month}` - Month from post date
-   `{day}` - Day from post date
-   `{time}` - Time from post date
-   `{post_id}` - Facebook post ID
-   `{album}` - Album name (if available)
-   `{index}` - Image index within the post (0, 1, 2, etc.)

**Default Template:** `{year}/{month}/{author}_{date_posted}_{index}`

**Example Output:**

```
2024/
  03/
    John_Doe_2024-03-15_0.jpg
    John_Doe_2024-03-15_1.jpg
  04/
    Jane_Smith_2024-04-20_0.jpg
```

## Files Modified

1. **`src/hooks/useFacebookFeedExport.ts`**

    - Added `generateFilePath` import
    - Fixed image download loop to use path templates
    - Added `openExportFolder()` function
    - Added logging for download paths
    - Changed unused `accessToken` parameter to `_accessToken`

2. **`packages/tauri-backend/src/lib.rs`**

    - Added `open_folder` command
    - Registered command in invoke handler

3. **`src/App.tsx`**

    - Added `openExportFolder` to destructured hook return
    - Added "Open Folder" button to UI

4. **`src/App.css`**
    - Added styles for `.export-btn.open-folder`
    - Added hover and disabled states

## Testing Recommendations

1. **Test Path Template Generation:**

    ```typescript
    // Try different templates:
    "{year}/{month}/{day}/{author}_{index}";
    "{author}/{album}/{date_posted}_{index}";
    "all_images/{post_id}_{index}";
    ```

2. **Verify File Organization:**

    - Start an export with default template
    - Check that directories are created properly
    - Verify filenames match the template pattern

3. **Test Open Folder Button:**

    - Click "Open Folder" after selecting a directory
    - Verify system file explorer opens to the correct location
    - Test that button is disabled during active export

4. **Check Logging:**
    - Open browser console
    - Start an export
    - Verify you see messages like:
        ```
        Downloading to: C:\Export\2024\03\John_Doe_2024-03-15_0.jpg
        Successfully saved: C:\Export\2024\03\John_Doe_2024-03-15_0.jpg
        ```

## Next Steps

Consider these enhancements:

1. Show a list of downloaded file paths in the UI
2. Add a file count display showing actual files in the directory
3. Add validation to check if files exist before downloading (skip duplicates)
4. Add preview thumbnails of downloaded images
5. Add option to view download history/log
