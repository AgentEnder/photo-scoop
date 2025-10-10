/**
 * Facebook OAuth Authentication Types
 */

export interface FacebookConfig {
    appId: string;
    // appSecret: string;
    redirectUri: string;
}

export interface FacebookAuthResponse {
    access_token: string;
    token_type: string;
    expires_in: number;
}

export interface FacebookUser {
    id: string;
    name: string;
    email?: string;
    picture?: {
        data: {
            url: string;
        };
    };
}

export interface FacebookTokenInfo {
    app_id: string;
    type: string;
    application: string;
    expires_at: number;
    is_valid: boolean;
    issued_at: number;
    user_id: string;
    scopes: string[];
}

export interface AuthState {
    isAuthenticated: boolean;
    user: FacebookUser | null;
    accessToken: string | null;
    expiresAt: number | null;
}

// Facebook Graph API - Post Types
export interface FacebookPost {
    id: string;
    created_time: string;
    updated_time?: string;
    message?: string;
    story?: string;
    from?: {
        id: string;
        name: string;
    };
    full_picture?: string;
    attachments?: {
        data: FacebookAttachment[];
    };
    object_id?: string;
}

export interface FacebookAttachment {
    type: string;
    media?: FacebookMedia;
    media_type?: string;
    target?: {
        id: string;
        url: string;
    };
    url?: string;
    title?: string;
    description?: string;
    subattachments?: {
        data: FacebookAttachment[];
    };
}

export interface FacebookMedia {
    image: {
        height: number;
        width: number;
        src: string;
    };
    source?: string;
}

export interface FacebookFeedResponse {
    data: FacebookPost[];
    paging?: {
        cursors?: {
            before: string;
            after: string;
        };
        next?: string;
        previous?: string;
    };
}

// Facebook /me/photos Types
export interface FacebookPhoto {
    id: string;
    created_time: string;
    updated_time?: string;
    from?: {
        id: string;
        name: string;
    };
    name?: string; // Caption/description
    picture?: string; // Thumbnail URL
    link?: string; // Link to the photo on Facebook
    images?: Array<{
        height: number;
        width: number;
        source: string;
    }>;
    place?: {
        id: string;
        name: string;
        location?: {
            city?: string;
            country?: string;
            latitude?: number;
            longitude?: number;
            street?: string;
            zip?: string;
        };
    };
    album?: {
        id: string;
        name: string;
        created_time: string;
    };
    backdated_time?: string; // When the photo was actually taken (if backdated)
    backdated_time_granularity?: string; // Granularity: year, month, day, hour, minute
}

export interface FacebookPhotosResponse {
    data: FacebookPhoto[];
    paging?: {
        cursors?: {
            before: string;
            after: string;
        };
        next?: string;
        previous?: string;
    };
}

// Facebook /me/videos Types
export interface FacebookVideo {
    id: string;
    created_time: string;
    updated_time?: string;
    from?: {
        id: string;
        name: string;
    };
    title?: string;
    description?: string;
    picture?: string; // Thumbnail URL
    source?: string; // Video file URL (highest quality available)
    format?: Array<{
        embed_html: string;
        filter: string;
        height: number;
        width: number;
        picture: string;
    }>;
    permalink_url?: string;
    place?: {
        id: string;
        name: string;
        location?: {
            city?: string;
            country?: string;
            latitude?: number;
            longitude?: number;
            street?: string;
            zip?: string;
        };
    };
    length?: number; // Duration in seconds
    backdated_time?: string;
    backdated_time_granularity?: string;
}

export interface FacebookVideosResponse {
    data: FacebookVideo[];
    paging?: {
        cursors?: {
            before: string;
            after: string;
        };
        next?: string;
        previous?: string;
    };
}

// Unified media type for processing
export interface MediaItem {
    id: string;
    type: "photo" | "video";
    url: string; // High-res source URL
    thumbnailUrl?: string;
    created_time: string;
    backdated_time?: string;
    from?: {
        id: string;
        name: string;
    };
    caption?: string;
    place?: {
        id: string;
        name: string;
        location?: {
            city?: string;
            country?: string;
            latitude?: number;
            longitude?: number;
            street?: string;
            zip?: string;
        };
    };
    album?: {
        id: string;
        name: string;
    };
    duration?: number; // For videos
}

// Export Configuration Types
export interface ExportConfig {
    saveDirectory: string;
    pathTemplate: string;
    overwriteExisting: boolean;
    includeFeedPosts: boolean; // Export from /me/feed
    includePhotos: boolean; // Export from /me/photos
    includeVideos: boolean; // Export from /me/videos
    writeExifData: boolean; // Write location and date to EXIF metadata
}

export interface DownloadItem {
    id: string;
    type: "photo" | "video";
    url: string;
    destinationPath: string;
    postId?: string;
    status: "pending" | "downloading" | "complete" | "error";
    progress?: number; // 0-100 for downloading status
    error?: string;
    timestamp: number;
    thumbnailUrl?: string;
    fileName: string;
}

export interface ExportProgress {
    totalPosts: number;
    processedPosts: number;
    totalPhotos: number;
    processedPhotos: number;
    totalVideos: number;
    processedVideos: number;
    totalImages: number;
    downloadedImages: number;
    downloadedVideos: number;
    currentPost?: string;
    currentImage?: string;
    errors: ExportError[];
}

export interface ExportError {
    message: string;
    postId?: string;
    imageUrl?: string;
    timestamp: number;
}

// Rate Limiting Types
export interface RateLimitState {
    requestsRemaining: number;
    resetTime: number; // Unix timestamp when limit resets
    isLimited: boolean;
}

// Resumable Export State
export interface ExportState {
    sessionId: string;
    startTime: number;
    lastUpdate: number;
    config: ExportConfig;
    progress: ExportProgress;
    rateLimit: RateLimitState;
    processedPostIds: string[];
    processedPhotoIds: string[];
    processedVideoIds: string[];
    downloadedImageUrls: string[];
    downloadedVideoUrls: string[];
    downloadItems: DownloadItem[]; // Track all individual download items
    nextFeedPageUrl?: string;
    nextPhotosPageUrl?: string;
    nextVideosPageUrl?: string;
    isPaused: boolean;
    isComplete: boolean;
    completedSources: {
        feed: boolean;
        photos: boolean;
        videos: boolean;
    };
}

export interface SavedExportState extends ExportState {
    version: string; // For backwards compatibility
}
