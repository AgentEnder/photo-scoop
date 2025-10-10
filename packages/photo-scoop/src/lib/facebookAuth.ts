/**
 * Facebook OAuth Authentication Utility
 * Implements the manual OAuth flow for desktop apps
 * Based on: https://developers.facebook.com/docs/facebook-login/guides/advanced/manual-flow/
 */

import { invoke } from "@tauri-apps/api/core";
import { get, set, STORE_KEYS } from "../state/lazy-store";
import type {
    FacebookConfig,
    FacebookAuthResponse,
    FacebookUser,
    FacebookFeedResponse,
    FacebookPost,
} from "../types/facebook";

const FACEBOOK_API_VERSION = "v24.0";
const FACEBOOK_GRAPH_API = `https://graph.facebook.com/${FACEBOOK_API_VERSION}`;
const FACEBOOK_OAUTH_DIALOG = `https://www.facebook.com/${FACEBOOK_API_VERSION}/dialog/oauth`;

export class FacebookAuth {
    private config: FacebookConfig;
    private state: string;

    constructor(config: FacebookConfig) {
        this.config = config;
        this.state = this.generateState();
    }

    /**
     * Generate a random state parameter for CSRF protection
     */
    private generateState(): string {
        return (
            Math.random().toString(36).substring(2, 15) +
            Math.random().toString(36).substring(2, 15)
        );
    }

    /**
     * Build the Facebook OAuth authorization URL
     * For desktop apps, response_type should be 'token'
     */
    getAuthorizationUrl(
        scopes: string[] = ["public_profile", "email"]
    ): string {
        const params = new URLSearchParams({
            client_id: this.config.appId,
            redirect_uri: this.config.redirectUri,
            state: this.state,
            response_type: "token", // Desktop apps must use 'token'
            scope: scopes.join(","),
            display: "popup",
        });

        return `${FACEBOOK_OAUTH_DIALOG}?${params.toString()}`;
    }

    /**
     * Open the Facebook login dialog in a webview
     * Uses Tauri's window API to create a webview
     */
    async login(scopes?: string[]): Promise<string> {
        const authUrl = this.getAuthorizationUrl(scopes);

        try {
            // Call Rust backend to open the OAuth window
            const response = await invoke<string>("open_oauth_window", {
                url: authUrl,
                redirectUri: this.config.redirectUri,
            });

            return response;
        } catch (error) {
            console.error("Facebook login failed:", error);
            throw new Error(`Facebook login failed: ${error}`);
        }
    }

    /**
     * Parse the access token from the redirect URL fragment
     */
    parseAccessToken(url: string): FacebookAuthResponse | null {
        try {
            let urlObj = new URL(url);
            const inner = urlObj.searchParams.get("close_uri");
            const params = new URLSearchParams(inner?.split("#")[1]);

            const accessToken = params.get("access_token");
            const tokenType = params.get("token_type");
            const expiresIn = params.get("expires_in");
            const state = params.get("state");

            // Verify state to prevent CSRF attacks
            if (state !== this.state) {
                throw new Error("State mismatch - possible CSRF attack");
            }

            if (!accessToken || !expiresIn) {
                return null;
            }

            return {
                access_token: accessToken,
                token_type: tokenType || "bearer",
                expires_in: parseInt(expiresIn, 10),
            };
        } catch (error) {
            console.error("Error parsing access token:", error);
            return null;
        }
    }

    /**
     * Get the current user's profile information
     */
    async getUserProfile(accessToken: string): Promise<FacebookUser> {
        const params = new URLSearchParams({
            fields: "id,name,email,picture",
            access_token: accessToken,
        });

        const response = await fetch(
            `${FACEBOOK_GRAPH_API}/me?${params.toString()}`
        );

        if (!response.ok) {
            throw new Error(
                `Failed to get user profile: ${response.statusText}`
            );
        }

        return await response.json();
    }

    /**
     * Check which permissions the user has granted
     */
    async getPermissions(
        accessToken: string
    ): Promise<Array<{ permission: string; status: string }>> {
        const params = new URLSearchParams({
            access_token: accessToken,
        });

        const response = await fetch(
            `${FACEBOOK_GRAPH_API}/me/permissions?${params.toString()}`
        );

        if (!response.ok) {
            throw new Error(
                `Failed to get permissions: ${response.statusText}`
            );
        }

        const data = await response.json();
        return data.data;
    }

    /**
     * Complete login flow: open dialog, get token, validate, and get user info
     */
    async completeLogin(
        scopes?: string[]
    ): Promise<{ user: FacebookUser; accessToken: string; expiresAt: number }> {
        const existingAccessToken = await get<string>(
            STORE_KEYS.FB_ACCESS_TOKEN
        );
        const existingExpiresAt = await get<number>(
            STORE_KEYS.FB_TOKEN_EXPIRES_AT
        );

        if (
            existingAccessToken &&
            existingExpiresAt &&
            existingExpiresAt > Date.now()
        ) {
            // Token may still be valid, no need to re-authenticate.
            try {
                const user = await this.getUserProfile(existingAccessToken);
                return {
                    user,
                    accessToken: existingAccessToken,
                    expiresAt: existingExpiresAt,
                };
            } catch (error) {
                console.warn(
                    "Existing token invalid, proceeding to login:",
                    error
                );
            }
        }

        // Step 1: Open login dialog and get redirect URL
        const redirectUrl = await this.login(scopes);

        console.log("JS Redirect URL:", redirectUrl);

        // Step 2: Parse access token from redirect URL
        const authResponse = this.parseAccessToken(redirectUrl);

        if (!authResponse) {
            throw new Error("Failed to parse access token from redirect");
        }

        const expiresAt = Date.now() + authResponse.expires_in * 1000;

        set(STORE_KEYS.FB_ACCESS_TOKEN, authResponse.access_token);
        set(STORE_KEYS.FB_TOKEN_EXPIRES_AT, expiresAt);

        // Step 4: Get user profile
        const user = await this.getUserProfile(authResponse.access_token);

        // Calculate expiration timestamp

        return {
            user,
            accessToken: authResponse.access_token,
            expiresAt,
        };
    }

    async logout() {
        const token = await get<string>(STORE_KEYS.FB_ACCESS_TOKEN);
        if (!token) {
            return;
        }

        set(STORE_KEYS.FB_ACCESS_TOKEN, null);
        set(STORE_KEYS.FB_TOKEN_EXPIRES_AT, null);

        const params = new URLSearchParams({
            access_token: token,
        });

        const response = await fetch(
            `${FACEBOOK_GRAPH_API}/me/permissions?${params.toString()}`,
            {
                method: "DELETE",
            }
        );

        if (!response.ok) {
            throw new Error(
                `Failed to revoke permissions: ${response.statusText}`
            );
        }
    }

    /**
     * Fetch posts from the user's feed
     * Includes posts made by the user, posts on their timeline, and posts they're tagged in
     */
    async getFeed(
        accessToken: string,
        limit: number = 25,
        nextPageUrl?: string
    ): Promise<FacebookFeedResponse> {
        let url: string;

        if (nextPageUrl) {
            // Use the next page URL directly from pagination
            url = nextPageUrl;
        } else {
            // Build initial request URL
            const params = new URLSearchParams({
                access_token: accessToken,
                limit: limit.toString(),
                fields: [
                    "id",
                    "created_time",
                    "updated_time",
                    "message",
                    "story",
                    "from",
                    "full_picture",
                    "attachments{media,media_type,type,target,url,title,description,subattachments}",
                    "object_id",
                ].join(","),
            });

            url = `${FACEBOOK_GRAPH_API}/me/feed?${params.toString()}`;
        }

        const response = await fetch(url);

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(
                `Failed to fetch feed: ${response.statusText}. ${
                    errorData.error?.message || ""
                }`
            );
        }

        const data: FacebookFeedResponse = await response.json();
        return data;
    }

    /**
     * Fetch all posts from the user's feed with pagination
     * Yields posts as they are fetched for progressive processing
     */
    async *getAllFeedPosts(
        accessToken: string,
        limit: number = 25,
        maxPosts?: number
    ): AsyncGenerator<FacebookPost[], void, unknown> {
        let nextPageUrl: string | undefined = undefined;
        let totalFetched = 0;

        while (true) {
            const response = await this.getFeed(
                accessToken,
                limit,
                nextPageUrl
            );

            if (!response.data || response.data.length === 0) {
                break;
            }

            yield response.data;
            totalFetched += response.data.length;

            // Check if we've reached the maximum
            if (maxPosts && totalFetched >= maxPosts) {
                break;
            }

            // Check if there's a next page
            if (response.paging?.next) {
                nextPageUrl = response.paging.next;
            } else {
                break;
            }
        }
    }

    /**
     * Extract all image URLs from a post's attachments
     */
    extractImageUrls(post: FacebookPost): string[] {
        const imageUrls: string[] = [];

        // Check for full_picture (thumbnail/preview)
        if (post.full_picture) {
            imageUrls.push(post.full_picture);
        }

        // Check attachments
        if (post.attachments?.data) {
            for (const attachment of post.attachments.data) {
                // Get main attachment media
                if (
                    attachment.media?.image?.src &&
                    (attachment.type === "photo" ||
                        attachment.media_type === "photo")
                ) {
                    imageUrls.push(attachment.media.image.src);
                }

                // Check for album/multi-photo posts (subattachments)
                if (attachment.subattachments?.data) {
                    for (const subattachment of attachment.subattachments
                        .data) {
                        if (
                            subattachment.media?.image?.src &&
                            (subattachment.type === "photo" ||
                                subattachment.media_type === "photo")
                        ) {
                            imageUrls.push(subattachment.media.image.src);
                        }
                    }
                }
            }
        }

        // Remove duplicates
        return [...new Set(imageUrls)];
    }

    /**
     * Fetch photos from /me/photos endpoint
     * Includes photos the user is tagged in
     */
    async getPhotos(
        accessToken: string,
        limit: number = 25,
        nextPageUrl?: string
    ): Promise<import("../types/facebook").FacebookPhotosResponse> {
        const url =
            nextPageUrl ||
            `${FACEBOOK_GRAPH_API}/me/photos?fields=id,created_time,from,name,picture,link,images,place,album,backdated_time,backdated_time_granularity&limit=${limit}`;

        const response = await fetch(url, {
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch photos: ${response.statusText}`);
        }

        return response.json();
    }

    /**
     * Fetch all photos from /me/photos with pagination
     */
    async *getAllPhotos(
        accessToken: string,
        limit: number = 25,
        maxPhotos?: number
    ): AsyncGenerator<
        import("../types/facebook").FacebookPhoto[],
        void,
        unknown
    > {
        let nextPageUrl: string | undefined = undefined;
        let totalFetched = 0;

        while (true) {
            const response = await this.getPhotos(
                accessToken,
                limit,
                nextPageUrl
            );

            if (!response.data || response.data.length === 0) {
                break;
            }

            yield response.data;
            totalFetched += response.data.length;

            if (maxPhotos && totalFetched >= maxPhotos) {
                break;
            }

            if (response.paging?.next) {
                nextPageUrl = response.paging.next;
            } else {
                break;
            }
        }
    }

    /**
     * Fetch videos from /me/videos endpoint
     */
    async getVideos(
        accessToken: string,
        limit: number = 25,
        nextPageUrl?: string
    ): Promise<import("../types/facebook").FacebookVideosResponse> {
        const url =
            nextPageUrl ||
            `${FACEBOOK_GRAPH_API}/me/videos/uploaded?fields=id,created_time,from,title,description,picture,source,permalink_url,place,length,backdated_time,backdated_time_granularity&limit=${limit}`;

        const response = await fetch(url, {
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch videos: ${response.statusText}`);
        }

        return response.json();
    }

    /**
     * Fetch all videos from /me/videos with pagination
     */
    async *getAllVideos(
        accessToken: string,
        limit: number = 25,
        maxVideos?: number
    ): AsyncGenerator<
        import("../types/facebook").FacebookVideo[],
        void,
        unknown
    > {
        let nextPageUrl: string | undefined = undefined;
        let totalFetched = 0;

        while (true) {
            const response = await this.getVideos(
                accessToken,
                limit,
                nextPageUrl
            );

            if (!response.data || response.data.length === 0) {
                break;
            }

            yield response.data;
            totalFetched += response.data.length;

            if (maxVideos && totalFetched >= maxVideos) {
                break;
            }

            if (response.paging?.next) {
                nextPageUrl = response.paging.next;
            } else {
                break;
            }
        }
    }
}

/**
 * Create a Facebook Auth instance with environment configuration
 */
export function createFacebookAuth(): FacebookAuth {
    const config: FacebookConfig = {
        appId: import.meta.env.VITE_FACEBOOK_APP_ID || "",
        redirectUri:
            import.meta.env.VITE_REDIRECT_URI ||
            "https://www.facebook.com/connect/login_success.html",
    };

    if (!config.appId) {
        throw new Error("Facebook App ID must be configured in .env file");
    }

    return new FacebookAuth(config);
}
