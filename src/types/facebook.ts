/**
 * Facebook OAuth Authentication Types
 */

export interface FacebookConfig {
  appId: string;
  appSecret: string;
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
