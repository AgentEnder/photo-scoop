/**
 * Image Download Utilities
 * Uses Tauri's upload plugin to download images from URLs
 */

import { download } from "@tauri-apps/plugin-upload";
import { mkdir, exists } from "@tauri-apps/plugin-fs";
import type { FacebookPost } from "../types/facebook";
import { generateFilePath } from "./pathTemplate";

export interface DownloadResult {
    success: boolean;
    savedPath?: string;
    error?: string;
}

export interface DownloadProgress {
    url: string;
    progress: number;
    total: number;
}

/**
 * Ensure a directory exists, creating it if necessary
 */
async function ensureDirectory(dirPath: string): Promise<void> {
    try {
        const dirExists = await exists(dirPath);
        if (!dirExists) {
            await mkdir(dirPath, { recursive: true });
        }
    } catch (error) {
        throw new Error(`Failed to create directory ${dirPath}: ${error}`);
    }
}

/**
 * Extract directory path from a full file path
 */
function getDirectoryPath(filePath: string): string {
    const parts = filePath.split("/");
    parts.pop(); // Remove filename
    return parts.join("/");
}

/**
 * Download an image from a URL to a specified path
 */
export async function downloadImage(
    url: string,
    destinationPath: string,
    onProgress?: (progress: DownloadProgress) => void
): Promise<DownloadResult> {
    try {
        // Ensure the directory exists
        const dirPath = getDirectoryPath(destinationPath);
        await ensureDirectory(dirPath);

        // Check if file already exists
        const fileExists = await exists(destinationPath);
        if (fileExists) {
            return {
                success: true,
                savedPath: destinationPath,
            };
        }

        // Download the file using Tauri's upload plugin
        await download(url, destinationPath, (payload) => {
            if (onProgress) {
                onProgress({
                    url,
                    progress: payload.progress,
                    total: payload.total,
                });
            }
        });

        return {
            success: true,
            savedPath: destinationPath,
        };
    } catch (error) {
        console.error(`Failed to download image from ${url}:`, error);
        return {
            success: false,
            error:
                error instanceof Error
                    ? error.message
                    : "Unknown error occurred",
        };
    }
}

/**
 * Download all images from a Facebook post
 */
export async function downloadPostImages(
    post: FacebookPost,
    imageUrls: string[],
    baseDir: string,
    pathTemplate: string,
    onProgress?: (current: number, total: number, url: string) => void
): Promise<{
    successful: string[];
    failed: Array<{ url: string; error: string }>;
}> {
    const successful: string[] = [];
    const failed: Array<{ url: string; error: string }> = [];

    for (let i = 0; i < imageUrls.length; i++) {
        const url = imageUrls[i];

        if (onProgress) {
            onProgress(i + 1, imageUrls.length, url);
        }

        try {
            // Generate the destination path using the template
            const destinationPath = generateFilePath(
                baseDir,
                pathTemplate,
                post,
                url,
                i
            );

            const result = await downloadImage(url, destinationPath);

            if (result.success) {
                successful.push(result.savedPath!);
            } else {
                failed.push({ url, error: result.error || "Unknown error" });
            }
        } catch (error) {
            failed.push({
                url,
                error:
                    error instanceof Error
                        ? error.message
                        : "Unknown error occurred",
            });
        }
    }

    return { successful, failed };
}

/**
 * Batch download images with concurrency control
 */
export async function batchDownloadImages(
    downloads: Array<{
        url: string;
        destinationPath: string;
    }>,
    concurrency: number = 3,
    onProgress?: (completed: number, total: number) => void
): Promise<{
    successful: string[];
    failed: Array<{ url: string; error: string }>;
}> {
    const successful: string[] = [];
    const failed: Array<{ url: string; error: string }> = [];
    let completed = 0;

    // Process downloads in batches with concurrency limit
    for (let i = 0; i < downloads.length; i += concurrency) {
        const batch = downloads.slice(i, i + concurrency);

        const results = await Promise.all(
            batch.map(async ({ url, destinationPath }) => {
                const result = await downloadImage(url, destinationPath);
                return { url, result };
            })
        );

        for (const { url, result } of results) {
            completed++;
            if (onProgress) {
                onProgress(completed, downloads.length);
            }

            if (result.success) {
                successful.push(result.savedPath!);
            } else {
                failed.push({ url, error: result.error || "Unknown error" });
            }
        }
    }

    return { successful, failed };
}
