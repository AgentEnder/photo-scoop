/**
 * React Hook for Facebook Authentication
 */

import { useState, useEffect, useCallback } from "react";
import { createFacebookAuth } from "../lib/facebookAuth";
import type { AuthState } from "../types/facebook";

const AUTH_STORAGE_KEY = "facebook_auth_state";

/**
 * Load authentication state from localStorage
 */
function loadAuthState(): AuthState {
    try {
        const stored = localStorage.getItem(AUTH_STORAGE_KEY);
        if (stored) {
            const state = JSON.parse(stored) as AuthState;

            // Check if token has expired
            if (state.expiresAt && state.expiresAt < Date.now()) {
                localStorage.removeItem(AUTH_STORAGE_KEY);
                return {
                    isAuthenticated: false,
                    user: null,
                    accessToken: null,
                    expiresAt: null,
                };
            }

            return state;
        }
    } catch (error) {
        console.error("Error loading auth state:", error);
    }

    return {
        isAuthenticated: false,
        user: null,
        accessToken: null,
        expiresAt: null,
    };
}

/**
 * Save authentication state to localStorage
 */
function saveAuthState(state: AuthState): void {
    try {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
        console.error("Error saving auth state:", error);
    }
}

/**
 * Clear authentication state from localStorage
 */
function clearAuthState(): void {
    localStorage.removeItem(AUTH_STORAGE_KEY);
}

export interface UseFacebookAuthReturn {
    authState: AuthState;
    login: (scopes?: string[]) => Promise<void>;
    logout: () => void;
    isLoading: boolean;
    error: string | null;
}

/**
 * Hook for Facebook authentication
 */
export function useFacebookAuth(): UseFacebookAuthReturn {
    const [authState, setAuthState] = useState<AuthState>(loadAuthState);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [fbAuth] = useState(() => createFacebookAuth());

    // Save auth state whenever it changes
    useEffect(() => {
        if (authState.isAuthenticated) {
            saveAuthState(authState);
        } else {
            clearAuthState();
        }
    }, [authState]);

    /**
     * Login with Facebook
     */
    const login = useCallback(async (scopes?: string[]) => {
        setIsLoading(true);
        setError(null);

        try {
            const { user, accessToken, expiresAt } = await fbAuth.completeLogin(
                scopes
            );

            const newAuthState: AuthState = {
                isAuthenticated: true,
                user,
                accessToken,
                expiresAt,
            };

            setAuthState(newAuthState);
        } catch (err) {
            const errorMessage =
                err instanceof Error
                    ? err.message
                    : "Failed to login with Facebook";
            setError(errorMessage);
            console.error("Facebook login error:", err);

            // Reset auth state on error
            setAuthState({
                isAuthenticated: false,
                user: null,
                accessToken: null,
                expiresAt: null,
            });
        } finally {
            setIsLoading(false);
        }
    }, []);

    /**
     * Logout and clear authentication state
     */
    const logout = useCallback(() => {
        setAuthState({
            isAuthenticated: false,
            user: null,
            accessToken: null,
            expiresAt: null,
        });
        clearAuthState();
        setError(null);
        fbAuth.logout();
    }, []);

    return {
        authState,
        login,
        logout,
        isLoading,
        error,
    };
}
