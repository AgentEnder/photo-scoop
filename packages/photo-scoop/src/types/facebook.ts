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

// Export Configuration Types
export interface ExportConfig {
    saveDirectory: string;
    pathTemplate: string;
    overwriteExisting: boolean;
}

export interface ExportProgress {
    totalPosts: number;
    processedPosts: number;
    totalImages: number;
    downloadedImages: number;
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
    downloadedImageUrls: string[];
    nextPageUrl?: string;
    isPaused: boolean;
    isComplete: boolean;
}

export interface SavedExportState extends ExportState {
    version: string; // For backwards compatibility
}
