/**
 * Facebook OAuth Authentication Utility
 * Implements the manual OAuth flow for desktop apps
 * Based on: https://developers.facebook.com/docs/facebook-login/guides/advanced/manual-flow/
 */

import { invoke } from '@tauri-apps/api/core';
import type { FacebookConfig, FacebookAuthResponse, FacebookUser, FacebookTokenInfo } from '../types/facebook';

const FACEBOOK_API_VERSION = 'v24.0';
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
    return Math.random().toString(36).substring(2, 15) + 
           Math.random().toString(36).substring(2, 15);
  }

  /**
   * Build the Facebook OAuth authorization URL
   * For desktop apps, response_type should be 'token'
   */
  getAuthorizationUrl(scopes: string[] = ['public_profile', 'email']): string {
    const params = new URLSearchParams({
      client_id: this.config.appId,
      redirect_uri: this.config.redirectUri,
      state: this.state,
      response_type: 'token', // Desktop apps must use 'token'
      scope: scopes.join(','),
      display: 'popup'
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
      const response = await invoke<string>('open_oauth_window', { 
        url: authUrl,
        redirectUri: this.config.redirectUri 
      });
      
      return response;
    } catch (error) {
      console.error('Facebook login failed:', error);
      throw new Error(`Facebook login failed: ${error}`);
    }
  }

  /**
   * Parse the access token from the redirect URL fragment
   */
  parseAccessToken(url: string): FacebookAuthResponse | null {
    try {
      // Extract fragment from URL (everything after #)
      const fragment = url.split('#')[1];
      if (!fragment) return null;

      const params = new URLSearchParams(fragment);
      
      const accessToken = params.get('access_token');
      const tokenType = params.get('token_type');
      const expiresIn = params.get('expires_in');
      const state = params.get('state');

      // Verify state to prevent CSRF attacks
      if (state !== this.state) {
        throw new Error('State mismatch - possible CSRF attack');
      }

      if (!accessToken || !expiresIn) {
        return null;
      }

      return {
        access_token: accessToken,
        token_type: tokenType || 'bearer',
        expires_in: parseInt(expiresIn, 10)
      };
    } catch (error) {
      console.error('Error parsing access token:', error);
      return null;
    }
  }

  /**
   * Inspect and validate an access token
   */
  async inspectToken(accessToken: string): Promise<FacebookTokenInfo> {
    const appAccessToken = `${this.config.appId}|${this.config.appSecret}`;
    
    const params = new URLSearchParams({
      input_token: accessToken,
      access_token: appAccessToken
    });

    const response = await fetch(`${FACEBOOK_GRAPH_API}/debug_token?${params.toString()}`);
    
    if (!response.ok) {
      throw new Error(`Token inspection failed: ${response.statusText}`);
    }

    const data = await response.json();
    return data.data;
  }

  /**
   * Get the current user's profile information
   */
  async getUserProfile(accessToken: string): Promise<FacebookUser> {
    const params = new URLSearchParams({
      fields: 'id,name,email,picture',
      access_token: accessToken
    });

    const response = await fetch(`${FACEBOOK_GRAPH_API}/me?${params.toString()}`);
    
    if (!response.ok) {
      throw new Error(`Failed to get user profile: ${response.statusText}`);
    }

    return await response.json();
  }

  /**
   * Check which permissions the user has granted
   */
  async getPermissions(accessToken: string): Promise<Array<{ permission: string; status: string }>> {
    const params = new URLSearchParams({
      access_token: accessToken
    });

    const response = await fetch(`${FACEBOOK_GRAPH_API}/me/permissions?${params.toString()}`);
    
    if (!response.ok) {
      throw new Error(`Failed to get permissions: ${response.statusText}`);
    }

    const data = await response.json();
    return data.data;
  }

  /**
   * Complete login flow: open dialog, get token, validate, and get user info
   */
  async completeLogin(scopes?: string[]): Promise<{ user: FacebookUser; accessToken: string; expiresAt: number }> {
    // Step 1: Open login dialog and get redirect URL
    const redirectUrl = await this.login(scopes);
    
    // Step 2: Parse access token from redirect URL
    const authResponse = this.parseAccessToken(redirectUrl);
    if (!authResponse) {
      throw new Error('Failed to parse access token from redirect');
    }

    // Step 3: Validate the token
    const tokenInfo = await this.inspectToken(authResponse.access_token);
    if (!tokenInfo.is_valid) {
      throw new Error('Access token is not valid');
    }

    // Verify the token is for our app
    if (tokenInfo.app_id !== this.config.appId) {
      throw new Error('Access token is for a different app');
    }

    // Step 4: Get user profile
    const user = await this.getUserProfile(authResponse.access_token);

    // Calculate expiration timestamp
    const expiresAt = Date.now() + (authResponse.expires_in * 1000);

    return {
      user,
      accessToken: authResponse.access_token,
      expiresAt
    };
  }
}

/**
 * Create a Facebook Auth instance with environment configuration
 */
export function createFacebookAuth(): FacebookAuth {
  const config: FacebookConfig = {
    appId: import.meta.env.VITE_FACEBOOK_APP_ID || '',
    appSecret: import.meta.env.VITE_FACEBOOK_APP_SECRET || '',
    redirectUri: import.meta.env.VITE_REDIRECT_URI || 'https://www.facebook.com/connect/login_success.html'
  };

  if (!config.appId || !config.appSecret) {
    throw new Error('Facebook App ID and App Secret must be configured in .env file');
  }

  return new FacebookAuth(config);
}
