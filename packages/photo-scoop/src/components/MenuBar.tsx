/**
 * MenuBar Component
 * Desktop-style menu bar with auth status and application actions
 */
import { window as t } from "@tauri-apps/api";
import { confirm } from "@tauri-apps/plugin-dialog";
import type { AuthState } from "../types/facebook";
import "./MenuBar.css";

interface MenuBarProps {
    authState: AuthState;
    onLogout: () => void;
    onSettings?: () => void;
}

export function MenuBar({ authState, onLogout, onSettings }: MenuBarProps) {
    const handleQuit = async () => {
        if (await confirm("Are you sure you want to quit?")) {
            // Tauri quit command
            t.getCurrentWindow().close();
        }
    };

    return (
        <div className='menu-bar'>
            <div className='menu-bar-left'>
                <h1 className='app-title'>Photo Scoop</h1>
            </div>

            <div className='menu-bar-right'>
                {authState.isAuthenticated && authState.user && (
                    <>
                        <div className='auth-status'>
                            {authState.user.picture && (
                                <img
                                    src={authState.user.picture.data.url}
                                    alt={authState.user.name}
                                    className='user-avatar'
                                />
                            )}
                            <span className='user-name'>
                                {authState.user.name}
                            </span>
                        </div>

                        <button
                            className='menu-btn'
                            onClick={onLogout}
                            title='Logout'
                        >
                            Logout
                        </button>
                    </>
                )}

                {onSettings && (
                    <button
                        className='menu-btn'
                        onClick={onSettings}
                        title='Settings'
                    >
                        ⚙️
                    </button>
                )}

                <button
                    className='menu-btn'
                    onClick={handleQuit}
                    title='Quit Application'
                >
                    ✕
                </button>
            </div>
        </div>
    );
}
