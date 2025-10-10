/**
 * Export State Management
 * Handles saving/loading export state for resumability and rate limiting
 */

import { get, set, STORE_KEYS } from "../state/lazy-store";
import type {
    ExportState,
    SavedExportState,
    RateLimitState,
    ExportConfig,
} from "../types/facebook";

const STATE_VERSION = "1.0.0";
const RATE_LIMIT_MAX = 200; // Facebook allows 200 requests per hour
const RATE_LIMIT_WINDOW = 60 * 60 * 1000; // 1 hour in milliseconds

/**
 * Generate a unique session ID
 */
export function generateSessionId(): string {
    return `export_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Create initial export state
 */
export function createInitialExportState(config: ExportConfig): ExportState {
    return {
        sessionId: generateSessionId(),
        startTime: Date.now(),
        lastUpdate: Date.now(),
        config,
        progress: {
            totalPosts: 0,
            processedPosts: 0,
            totalPhotos: 0,
            processedPhotos: 0,
            totalVideos: 0,
            processedVideos: 0,
            totalImages: 0,
            downloadedImages: 0,
            downloadedVideos: 0,
            errors: [],
        },
        rateLimit: {
            requestsRemaining: RATE_LIMIT_MAX,
            resetTime: Date.now() + RATE_LIMIT_WINDOW,
            isLimited: false,
        },
        processedPostIds: [],
        processedPhotoIds: [],
        processedVideoIds: [],
        downloadedImageUrls: [],
        downloadedVideoUrls: [],
        downloadItems: [],
        isPaused: false,
        isComplete: false,
        completedSources: {
            feed: false,
            photos: false,
            videos: false,
        },
    };
}

/**
 * Save export state to storage
 */
export async function saveExportState(state: ExportState): Promise<void> {
    const savedState: SavedExportState = {
        ...state,
        version: STATE_VERSION,
        lastUpdate: Date.now(),
    };

    await set(STORE_KEYS.EXPORT_STATE, savedState);
}

/**
 * Load export state from storage
 */
export async function loadExportState(): Promise<ExportState | null> {
    try {
        const savedState = await get<SavedExportState>(STORE_KEYS.EXPORT_STATE);

        if (!savedState) {
            return null;
        }

        // Check version compatibility
        if (savedState.version !== STATE_VERSION) {
            console.warn("Export state version mismatch, discarding old state");
            await clearExportState();
            return null;
        }

        return savedState;
    } catch (error) {
        console.error("Error loading export state:", error);
        return null;
    }
}

/**
 * Clear export state from storage
 */
export async function clearExportState(): Promise<void> {
    await set(STORE_KEYS.EXPORT_STATE, null);
}

/**
 * Update rate limit state based on API response
 */
export function updateRateLimitFromResponse(
    currentState: RateLimitState,
    headers?: Headers
): RateLimitState {
    // Facebook Graph API includes rate limit headers
    // X-App-Usage or X-Business-Use-Case-Usage

    if (!headers) {
        // Decrement locally tracked requests
        const newRemaining = Math.max(0, currentState.requestsRemaining - 1);

        return {
            ...currentState,
            requestsRemaining: newRemaining,
            isLimited: newRemaining <= 0,
        };
    }

    // Parse Facebook's rate limit headers if available
    const appUsage = headers.get("X-App-Usage");
    if (appUsage) {
        try {
            const usage = JSON.parse(appUsage);
            // Facebook returns percentage used (0-100)
            const percentUsed = usage.call_count || 0;
            const remaining = Math.floor(
                RATE_LIMIT_MAX * (1 - percentUsed / 100)
            );

            return {
                requestsRemaining: Math.max(0, remaining),
                resetTime: currentState.resetTime,
                isLimited: remaining <= 10, // Be conservative
            };
        } catch (error) {
            console.error("Error parsing rate limit header:", error);
        }
    }

    // Fallback to local tracking
    return updateRateLimitFromResponse(currentState);
}

/**
 * Check if rate limit has reset
 */
export function checkRateLimitReset(rateLimit: RateLimitState): RateLimitState {
    const now = Date.now();

    if (now >= rateLimit.resetTime) {
        return {
            requestsRemaining: RATE_LIMIT_MAX,
            resetTime: now + RATE_LIMIT_WINDOW,
            isLimited: false,
        };
    }

    return rateLimit;
}

/**
 * Calculate delay before next request (exponential backoff when limited)
 */
export function calculateRateLimitDelay(rateLimit: RateLimitState): number {
    if (!rateLimit.isLimited) {
        return 0;
    }

    const now = Date.now();
    const timeUntilReset = Math.max(0, rateLimit.resetTime - now);

    // If we're rate limited, wait until reset time
    return timeUntilReset;
}

/**
 * Check if a post has already been processed
 */
export function isPostProcessed(state: ExportState, postId: string): boolean {
    return state.processedPostIds.includes(postId);
}

/**
 * Check if an image has already been downloaded
 */
export function isImageDownloaded(
    state: ExportState,
    imageUrl: string
): boolean {
    return state.downloadedImageUrls.includes(imageUrl);
}

/**
 * Mark a post as processed
 */
export function markPostProcessed(
    state: ExportState,
    postId: string
): ExportState {
    if (state.processedPostIds.includes(postId)) {
        return state;
    }

    return {
        ...state,
        processedPostIds: [...state.processedPostIds, postId],
        progress: {
            ...state.progress,
            processedPosts: state.progress.processedPosts + 1,
        },
    };
}

/**
 * Mark an image as downloaded
 */
export function markImageDownloaded(
    state: ExportState,
    imageUrl: string
): ExportState {
    if (state.downloadedImageUrls.includes(imageUrl)) {
        return state;
    }

    return {
        ...state,
        downloadedImageUrls: [...state.downloadedImageUrls, imageUrl],
        progress: {
            ...state.progress,
            downloadedImages: state.progress.downloadedImages + 1,
        },
    };
}

/**
 * Add an error to the export state
 */
export function addExportError(
    state: ExportState,
    message: string,
    postId?: string,
    imageUrl?: string
): ExportState {
    return {
        ...state,
        progress: {
            ...state.progress,
            errors: [
                ...state.progress.errors,
                {
                    message,
                    postId,
                    imageUrl,
                    timestamp: Date.now(),
                },
            ],
        },
    };
}

/**
 * Estimate time remaining based on current progress
 */
export function estimateTimeRemaining(state: ExportState): number {
    const { progress, startTime } = state;
    const elapsed = Date.now() - startTime;

    if (progress.processedPosts === 0) {
        return 0;
    }

    const avgTimePerPost = elapsed / progress.processedPosts;
    const remainingPosts = progress.totalPosts - progress.processedPosts;

    return Math.ceil(avgTimePerPost * remainingPosts);
}

/**
 * Format milliseconds into human-readable time
 */
export function formatTime(ms: number): string {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) {
        return `${hours}h ${minutes % 60}m`;
    } else if (minutes > 0) {
        return `${minutes}m ${seconds % 60}s`;
    } else {
        return `${seconds}s`;
    }
}
