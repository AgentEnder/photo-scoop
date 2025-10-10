/**
 * React Hook for Facebook Feed Export
 * Manages the complete export process with rate limiting and resumability
 */

import { useState, useCallback, useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { createFacebookAuth } from "../lib/facebookAuth";
import { downloadImage } from "../lib/imageDownload";
import { generateFilePath } from "../lib/pathTemplate";
import {
    createInitialExportState,
    saveExportState,
    loadExportState,
    clearExportState,
    updateRateLimitFromResponse,
    checkRateLimitReset,
    calculateRateLimitDelay,
    isPostProcessed,
    isImageDownloaded,
    markPostProcessed,
    markImageDownloaded,
    addExportError,
    estimateTimeRemaining,
    formatTime,
} from "../lib/exportState";
import type {
    ExportState,
    ExportConfig,
    FacebookPost,
} from "../types/facebook";

export interface UseFacebookFeedExportReturn {
    exportState: ExportState | null;
    isExporting: boolean;
    canResume: boolean;
    startExport: (config: ExportConfig, accessToken: string) => Promise<void>;
    pauseExport: () => void;
    resumeExport: (accessToken: string) => Promise<void>;
    cancelExport: () => Promise<void>;
    selectDirectory: () => Promise<string | null>;
    openExportFolder: () => Promise<void>;
    estimatedTimeRemaining: string;
    error: string | null;
}

export function useFacebookFeedExport(): UseFacebookFeedExportReturn {
    const [exportState, setExportState] = useState<ExportState | null>(null);
    const [isExporting, setIsExporting] = useState(false);
    const [canResume, setCanResume] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [estimatedTimeRemaining, setEstimatedTimeRemaining] = useState("--");

    const abortControllerRef = useRef<AbortController | null>(null);
    const fbAuthRef = useRef(createFacebookAuth());

    // Check for existing export state on mount
    useEffect(() => {
        const checkExistingState = async () => {
            const savedState = await loadExportState();
            if (savedState && !savedState.isComplete) {
                setExportState(savedState);
                setCanResume(true);
            }
        };

        checkExistingState();
    }, []);

    // Update estimated time remaining
    useEffect(() => {
        if (!exportState || !isExporting) {
            setEstimatedTimeRemaining("--");
            return;
        }

        const interval = setInterval(() => {
            const timeMs = estimateTimeRemaining(exportState);
            setEstimatedTimeRemaining(formatTime(timeMs));
        }, 1000);

        return () => clearInterval(interval);
    }, [exportState, isExporting]);

    /**
     * Select a directory for saving images
     */
    const selectDirectory = useCallback(async (): Promise<string | null> => {
        try {
            const result = await invoke<string | null>("select_directory");
            return result || null;
        } catch (err) {
            console.error("Failed to select directory:", err);
            setError("Failed to open directory picker");
            return null;
        }
    }, []);

    /**
     * Process a single post and download its images
     */
    const processPost = useCallback(
        async (
            post: FacebookPost,
            state: ExportState,
            _accessToken: string
        ): Promise<ExportState> => {
            let updatedState = state;

            // Skip if already processed
            if (isPostProcessed(state, post.id)) {
                return state;
            }

            try {
                // Extract image URLs from the post
                const imageUrls = fbAuthRef.current.extractImageUrls(post);

                // Update total images count
                updatedState = {
                    ...updatedState,
                    progress: {
                        ...updatedState.progress,
                        totalImages:
                            updatedState.progress.totalImages +
                            imageUrls.length,
                    },
                };

                // Download each image
                for (let i = 0; i < imageUrls.length; i++) {
                    const imageUrl = imageUrls[i];

                    // Skip if already downloaded
                    if (isImageDownloaded(updatedState, imageUrl)) {
                        console.log(`Image already downloaded: ${imageUrl}`);
                        continue;
                    }

                    // Check if export was cancelled
                    if (abortControllerRef.current?.signal.aborted) {
                        throw new Error("Export cancelled");
                    }

                    try {
                        // Generate the full destination path using the template
                        const destinationPath = generateFilePath(
                            updatedState.config.saveDirectory,
                            updatedState.config.pathTemplate,
                            post,
                            imageUrl,
                            i
                        );

                        const fileName = destinationPath.split(/[/\\]/).pop() || `image_${i}`;

                        // Create download item
                        const downloadItem: import("../types/facebook").DownloadItem = {
                            id: `${post.id}_${i}_${Date.now()}`,
                            type: "photo",
                            url: imageUrl,
                            destinationPath,
                            postId: post.id,
                            status: "downloading",
                            timestamp: Date.now(),
                            fileName,
                        };

                        // Add to download items
                        updatedState = {
                            ...updatedState,
                            downloadItems: [...updatedState.downloadItems, downloadItem],
                        };
                        setExportState(updatedState);

                        console.log(`Downloading to: ${destinationPath}`);

                        const result = await downloadImage(
                            imageUrl,
                            destinationPath
                        );

                        if (result.success) {
                            updatedState = markImageDownloaded(
                                updatedState,
                                imageUrl
                            );
                            
                            // Update download item to complete
                            updatedState = {
                                ...updatedState,
                                downloadItems: updatedState.downloadItems.map((item) =>
                                    item.id === downloadItem.id
                                        ? { ...item, status: "complete" as const }
                                        : item
                                ),
                            };

                            console.log(
                                `Successfully saved: ${result.savedPath}`
                            );
                        } else {
                            // Update download item to error
                            updatedState = {
                                ...updatedState,
                                downloadItems: updatedState.downloadItems.map((item) =>
                                    item.id === downloadItem.id
                                        ? {
                                              ...item,
                                              status: "error" as const,
                                              error: result.error || "Failed to download image",
                                          }
                                        : item
                                ),
                            };

                            updatedState = addExportError(
                                updatedState,
                                result.error || "Failed to download image",
                                post.id,
                                imageUrl
                            );
                        }
                    } catch (err) {
                        updatedState = addExportError(
                            updatedState,
                            err instanceof Error
                                ? err.message
                                : "Unknown download error",
                            post.id,
                            imageUrl
                        );
                    }

                    // Update state and save progress
                    updatedState = {
                        ...updatedState,
                        progress: {
                            ...updatedState.progress,
                            currentImage: imageUrl,
                        },
                    };
                    setExportState(updatedState);
                    await saveExportState(updatedState);
                }

                // Mark post as processed
                updatedState = markPostProcessed(updatedState, post.id);
                updatedState = {
                    ...updatedState,
                    progress: {
                        ...updatedState.progress,
                        currentPost: post.message || post.story || post.id,
                    },
                };
            } catch (err) {
                updatedState = addExportError(
                    updatedState,
                    err instanceof Error
                        ? err.message
                        : "Failed to process post",
                    post.id
                );
            }

            return updatedState;
        },
        []
    );

    /**
     * Main export loop
     */
    const runExport = useCallback(
        async (initialState: ExportState, accessToken: string) => {
            let state = initialState;
            abortControllerRef.current = new AbortController();

            try {
                setIsExporting(true);
                setError(null);

                // Fetch all posts with pagination
                const generator = fbAuthRef.current.getAllFeedPosts(
                    accessToken,
                    25
                );

                for await (const posts of generator) {
                    // Check rate limit
                    state.rateLimit = checkRateLimitReset(state.rateLimit);

                    if (state.rateLimit.isLimited) {
                        const delay = calculateRateLimitDelay(state.rateLimit);
                        if (delay > 0) {
                            state = addExportError(
                                state,
                                `Rate limited. Waiting ${formatTime(
                                    delay
                                )} before continuing...`
                            );
                            setExportState(state);
                            await saveExportState(state);

                            // Wait for rate limit to reset
                            await new Promise((resolve) =>
                                setTimeout(resolve, delay)
                            );
                            state.rateLimit = checkRateLimitReset(
                                state.rateLimit
                            );
                        }
                    }

                    // Update rate limit after API call
                    state.rateLimit = updateRateLimitFromResponse(
                        state.rateLimit
                    );

                    // Update total posts count
                    state = {
                        ...state,
                        progress: {
                            ...state.progress,
                            totalPosts:
                                state.progress.totalPosts + posts.length,
                        },
                    };

                    // Process each post
                    for (const post of posts) {
                        if (abortControllerRef.current?.signal.aborted) {
                            state.isPaused = true;
                            await saveExportState(state);
                            return;
                        }

                        state = await processPost(post, state, accessToken);
                        setExportState(state);
                    }

                    // Save progress after each batch
                    await saveExportState(state);
                }

                // Export complete
                state = {
                    ...state,
                    isComplete: true,
                    isPaused: false,
                };
                setExportState(state);
                await saveExportState(state);
            } catch (err) {
                const errorMessage =
                    err instanceof Error ? err.message : "Export failed";
                setError(errorMessage);
                state = addExportError(state, errorMessage);
                setExportState(state);
                await saveExportState(state);
            } finally {
                setIsExporting(false);
            }
        },
        [processPost]
    );

    /**
     * Start a new export
     */
    const startExport = useCallback(
        async (config: ExportConfig, accessToken: string) => {
            // Clear any existing state
            await clearExportState();

            const initialState = createInitialExportState(config);
            setExportState(initialState);
            setCanResume(false);

            await runExport(initialState, accessToken);
        },
        [runExport]
    );

    /**
     * Pause the current export
     */
    const pauseExport = useCallback(() => {
        abortControllerRef.current?.abort();
        setIsExporting(false);
        setCanResume(true);
    }, []);

    /**
     * Resume a paused export
     */
    const resumeExport = useCallback(
        async (accessToken: string) => {
            if (!exportState) {
                setError("No export state to resume");
                return;
            }

            const updatedState = {
                ...exportState,
                isPaused: false,
            };
            setExportState(updatedState);
            setCanResume(false);

            await runExport(updatedState, accessToken);
        },
        [exportState, runExport]
    );

    /**
     * Cancel and clear the current export
     */
    const cancelExport = useCallback(async () => {
        abortControllerRef.current?.abort();
        await clearExportState();
        setExportState(null);
        setIsExporting(false);
        setCanResume(false);
        setError(null);
    }, []);

    /**
     * Open the export folder in the system file explorer
     */
    const openExportFolder = useCallback(async () => {
        if (!exportState?.config.saveDirectory) {
            setError("No export folder selected");
            return;
        }

        try {
            await invoke("open_folder", {
                path: exportState.config.saveDirectory,
            });
        } catch (err) {
            setError(
                err instanceof Error
                    ? `Failed to open folder: ${err.message}`
                    : "Failed to open folder"
            );
        }
    }, [exportState]);

    return {
        exportState,
        isExporting,
        canResume,
        startExport,
        pauseExport,
        resumeExport,
        cancelExport,
        selectDirectory,
        openExportFolder,
        estimatedTimeRemaining,
        error,
    };
}
