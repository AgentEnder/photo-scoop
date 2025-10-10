/**
 * Path Template Utilities
 * Provides functions to parse and apply path templates for downloaded files
 */

import type { FacebookPost } from "../types/facebook";

export interface TemplateTokens {
    author: string;
    author_id: string;
    date_posted: string;
    year: string;
    month: string;
    day: string;
    time: string;
    post_id: string;
    album?: string;
    index: number;
}

/**
 * Available template tokens that can be used in path templates
 */
export const AVAILABLE_TOKENS = [
    { token: "{author}", description: "Post author name" },
    { token: "{author_id}", description: "Post author ID" },
    { token: "{date_posted}", description: "Date posted (YYYY-MM-DD)" },
    { token: "{year}", description: "Year (YYYY)" },
    { token: "{month}", description: "Month (MM)" },
    { token: "{day}", description: "Day (DD)" },
    { token: "{time}", description: "Time (HH-MM-SS)" },
    { token: "{post_id}", description: "Post ID" },
    { token: "{album}", description: "Album name (if available)" },
    { token: "{index}", description: "Image index in post" },
];

/**
 * Default path template
 */
export const DEFAULT_TEMPLATE = "{year}/{month}/{author}_{date_posted}_{index}";

/**
 * Sanitize a filename by removing or replacing invalid characters
 */
export function sanitizeFilename(filename: string): string {
    // Replace invalid filename characters with underscore
    return filename
        .replace(/[<>:"/\\|?*\x00-\x1F]/g, "_")
        .replace(/\s+/g, "_")
        .replace(/_+/g, "_")
        .trim();
}

/**
 * Extract tokens from a Facebook post
 */
export function extractTokens(
    post: FacebookPost,
    imageIndex: number = 0,
    album?: string
): TemplateTokens {
    const createdDate = new Date(post.created_time);
    const authorName = post.from?.name || "unknown";
    const authorId = post.from?.id || "unknown";

    const year = createdDate.getFullYear().toString();
    const month = (createdDate.getMonth() + 1).toString().padStart(2, "0");
    const day = createdDate.getDate().toString().padStart(2, "0");
    const hours = createdDate.getHours().toString().padStart(2, "0");
    const minutes = createdDate.getMinutes().toString().padStart(2, "0");
    const seconds = createdDate.getSeconds().toString().padStart(2, "0");

    return {
        author: sanitizeFilename(authorName),
        author_id: authorId,
        date_posted: `${year}-${month}-${day}`,
        year,
        month,
        day,
        time: `${hours}-${minutes}-${seconds}`,
        post_id: post.id.replace(/[^a-zA-Z0-9]/g, "_"),
        album: album ? sanitizeFilename(album) : undefined,
        index: imageIndex,
    };
}

/**
 * Apply a template string with token substitution
 */
export function applyTemplate(
    template: string,
    tokens: TemplateTokens
): string {
    let result = template;

    // Replace each token
    result = result.replace(/\{author\}/g, tokens.author);
    result = result.replace(/\{author_id\}/g, tokens.author_id);
    result = result.replace(/\{date_posted\}/g, tokens.date_posted);
    result = result.replace(/\{year\}/g, tokens.year);
    result = result.replace(/\{month\}/g, tokens.month);
    result = result.replace(/\{day\}/g, tokens.day);
    result = result.replace(/\{time\}/g, tokens.time);
    result = result.replace(/\{post_id\}/g, tokens.post_id);
    result = result.replace(
        /\{index\}/g,
        tokens.index.toString().padStart(3, "0")
    );

    // Handle optional album token
    if (tokens.album) {
        result = result.replace(/\{album\}/g, tokens.album);
    } else {
        // Remove album token if not available
        result = result.replace(/\{album\}/g, "no_album");
    }

    // Sanitize the final path
    return result;
}

/**
 * Get file extension from URL or default to .jpg
 */
export function getFileExtension(url: string): string {
    try {
        const urlObj = new URL(url);
        const pathname = urlObj.pathname;
        const match = pathname.match(/\.(jpg|jpeg|png|gif|webp|bmp)$/i);
        return match ? match[0].toLowerCase() : ".jpg";
    } catch {
        return ".jpg";
    }
}

/**
 * Generate a full file path from a template
 */
export function generateFilePath(
    baseDir: string,
    template: string,
    post: FacebookPost,
    imageUrl: string,
    imageIndex: number = 0,
    album?: string
): string {
    const tokens = extractTokens(post, imageIndex, album);
    const path = applyTemplate(template, tokens);
    const extension = getFileExtension(imageUrl);

    // Combine base directory, template path, and extension
    // Normalize path separators for the OS
    const fullPath = `${baseDir}/${path}${extension}`.replace(/\\/g, "/");

    return fullPath;
}

/**
 * Validate a template string
 */
export function validateTemplate(template: string): {
    valid: boolean;
    error?: string;
} {
    if (!template || template.trim().length === 0) {
        return { valid: false, error: "Template cannot be empty" };
    }

    // Check for invalid characters that could cause file system issues
    if (/[<>:"|?*\x00-\x1F]/.test(template)) {
        return {
            valid: false,
            error: "Template contains invalid characters for file paths",
        };
    }

    // Check if it contains at least one valid token
    const hasValidToken = AVAILABLE_TOKENS.some((t) =>
        template.includes(t.token)
    );

    if (!hasValidToken) {
        return {
            valid: false,
            error: "Template should contain at least one token",
        };
    }

    return { valid: true };
}
