import { LazyStore } from "@tauri-apps/plugin-store";

export const STORE_KEYS = {
    FB_ACCESS_TOKEN: "fb_access_token",
    FB_TOKEN_EXPIRES_AT: "fb_token_expires_at",
    EXPORT_STATE: "export_state",
} as const;

const store = new LazyStore("app-store.json", {
    autoSave: true,
    defaults: {},
});

export function get<T>(key: string): Promise<T | undefined> {
    return store.get<T>(key);
}

export function set<T>(key: string, value: T): Promise<void> {
    store.set(key, value);
    return store.save();
}
