import { useState } from "react";
import { useFacebookAuth } from "./hooks/useFacebookAuth";
import { useFacebookFeedExport } from "./hooks/useFacebookFeedExport";
import { DEFAULT_TEMPLATE, AVAILABLE_TOKENS } from "./lib/pathTemplate";
import type { ExportConfig } from "./types/facebook";
import "./App.css";

function App() {
    const { authState, login, logout, isLoading, error } = useFacebookAuth();
    const {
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
        error: exportError,
    } = useFacebookFeedExport();

    const [saveDirectory, setSaveDirectory] = useState<string>("");
    const [pathTemplate, setPathTemplate] = useState<string>(DEFAULT_TEMPLATE);
    const [showTokens, setShowTokens] = useState(false);

    const handleLogin = async () => {
        // Request user_posts permission for feed access
        await login(["public_profile", "email", "user_posts"]);
    };

    const handleSelectDirectory = async () => {
        const dir = await selectDirectory();
        if (dir) {
            setSaveDirectory(dir);
        }
    };

    const handleStartExport = async () => {
        if (!saveDirectory) {
            alert("Please select a save directory first");
            return;
        }

        if (!authState.accessToken) {
            alert("Not authenticated");
            return;
        }

        const config: ExportConfig = {
            saveDirectory,
            pathTemplate,
            overwriteExisting: false,
        };

        await startExport(config, authState.accessToken);
    };

    const handleResumeExport = async () => {
        if (!authState.accessToken) {
            alert("Not authenticated");
            return;
        }

        await resumeExport(authState.accessToken);
    };

    return (
        <main className='container'>
            <h1>Tauri + Facebook Authentication</h1>

            {!authState.isAuthenticated ? (
                <div className='auth-section'>
                    <h2>Login with Facebook</h2>
                    <p>
                        Click the button below to authenticate with your
                        Facebook account.
                    </p>

                    <button
                        onClick={handleLogin}
                        disabled={isLoading}
                        className='facebook-login-btn'
                    >
                        {isLoading ? "Logging in..." : "Login with Facebook"}
                    </button>

                    {error && (
                        <div className='error-message'>
                            <p>❌ Error: {error}</p>
                            <p
                                style={{
                                    fontSize: "0.9em",
                                    marginTop: "0.5rem",
                                }}
                            >
                                Make sure you've configured your Facebook App ID
                                in the .env file
                            </p>
                        </div>
                    )}

                    <div className='setup-instructions'>
                        <h3>Setup Instructions:</h3>
                        <ol>
                            <li>
                                Create a Facebook App at{" "}
                                <a
                                    href='https://developers.facebook.com/apps/'
                                    target='_blank'
                                    rel='noopener noreferrer'
                                >
                                    developers.facebook.com
                                </a>
                            </li>
                            <li>Add Facebook Login product to your app</li>
                            <li>
                                In Facebook Login settings, add this redirect
                                URI:{" "}
                                <code>
                                    https://www.facebook.com/connect/login_success.html
                                </code>
                            </li>
                            <li>
                                Copy your App ID and App Secret to the{" "}
                                <code>.env</code> file
                            </li>
                            <li>Restart the app</li>
                        </ol>
                    </div>
                </div>
            ) : (
                <div className='user-section'>
                    <h2>Welcome, {authState.user?.name}!</h2>

                    <div className='user-info'>
                        {authState.user?.picture && (
                            <img
                                src={authState.user.picture.data.url}
                                alt={authState.user.name}
                                className='profile-picture'
                            />
                        )}

                        <div className='user-details'>
                            <p>
                                <strong>Name:</strong> {authState.user?.name}
                            </p>
                            <p>
                                <strong>User ID:</strong> {authState.user?.id}
                            </p>
                            {authState.user?.email && (
                                <p>
                                    <strong>Email:</strong>{" "}
                                    {authState.user.email}
                                </p>
                            )}
                            <p>
                                <strong>Token expires:</strong>{" "}
                                {authState.expiresAt
                                    ? new Date(
                                          authState.expiresAt
                                      ).toLocaleString()
                                    : "Unknown"}
                            </p>
                        </div>
                    </div>

                    <button onClick={logout} className='logout-btn'>
                        Logout
                    </button>

                    {/* Export Section */}
                    <div className='export-section'>
                        <h3>📥 Export Facebook Photos</h3>
                        <p>
                            Download all photos from your Facebook feed
                            including posts by you, posts on your timeline, and
                            posts you're tagged in.
                        </p>

                        {/* Configuration */}
                        <div className='export-config'>
                            <div className='config-row'>
                                <label>Save Directory:</label>
                                <div className='directory-select'>
                                    <input
                                        type='text'
                                        value={saveDirectory}
                                        readOnly
                                        placeholder='Click "Select Directory" to choose...'
                                    />
                                    <button onClick={handleSelectDirectory}>
                                        Select Directory
                                    </button>
                                </div>
                            </div>

                            <div className='config-row'>
                                <label>Path Template:</label>
                                <input
                                    type='text'
                                    value={pathTemplate}
                                    onChange={(e) =>
                                        setPathTemplate(e.target.value)
                                    }
                                    placeholder={DEFAULT_TEMPLATE}
                                />
                                <button
                                    onClick={() => setShowTokens(!showTokens)}
                                    className='help-btn'
                                >
                                    ?
                                </button>
                            </div>

                            {showTokens && (
                                <div className='template-tokens'>
                                    <p>
                                        <strong>Available tokens:</strong>
                                    </p>
                                    <ul>
                                        {AVAILABLE_TOKENS.map((token) => (
                                            <li key={token.token}>
                                                <code>{token.token}</code> -{" "}
                                                {token.description}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>

                        {/* Export Controls */}
                        <div className='export-controls'>
                            {!isExporting && !canResume && (
                                <button
                                    onClick={handleStartExport}
                                    className='export-btn start'
                                    disabled={!saveDirectory}
                                >
                                    Start Export
                                </button>
                            )}

                            {isExporting && (
                                <button
                                    onClick={pauseExport}
                                    className='export-btn pause'
                                >
                                    Pause Export
                                </button>
                            )}

                            {canResume && (
                                <>
                                    <button
                                        onClick={handleResumeExport}
                                        className='export-btn resume'
                                    >
                                        Resume Export
                                    </button>
                                    <button
                                        onClick={cancelExport}
                                        className='export-btn cancel'
                                    >
                                        Cancel Export
                                    </button>
                                </>
                            )}

                            {exportState &&
                                exportState.config.saveDirectory && (
                                    <button
                                        onClick={openExportFolder}
                                        className='export-btn open-folder'
                                        disabled={isExporting}
                                    >
                                        📂 Open Export Folder
                                    </button>
                                )}
                        </div>

                        {/* Progress Display */}
                        {exportState && (
                            <div className='export-progress'>
                                <h4>Progress</h4>

                                <div className='progress-stats'>
                                    <div className='stat'>
                                        <span>Posts:</span>
                                        <strong>
                                            {
                                                exportState.progress
                                                    .processedPosts
                                            }{" "}
                                            / {exportState.progress.totalPosts}
                                        </strong>
                                    </div>
                                    <div className='stat'>
                                        <span>Images:</span>
                                        <strong>
                                            {
                                                exportState.progress
                                                    .downloadedImages
                                            }{" "}
                                            / {exportState.progress.totalImages}
                                        </strong>
                                    </div>
                                    <div className='stat'>
                                        <span>Time remaining:</span>
                                        <strong>
                                            {estimatedTimeRemaining}
                                        </strong>
                                    </div>
                                </div>

                                {exportState.progress.currentPost && (
                                    <div className='current-item'>
                                        <p>
                                            <strong>Current post:</strong>{" "}
                                            {exportState.progress.currentPost.substring(
                                                0,
                                                50
                                            )}
                                            {exportState.progress.currentPost
                                                .length > 50
                                                ? "..."
                                                : ""}
                                        </p>
                                    </div>
                                )}

                                {/* Rate Limit Info */}
                                {exportState.rateLimit.isLimited && (
                                    <div className='rate-limit-warning'>
                                        ⚠️ Rate limited.{" "}
                                        {
                                            exportState.rateLimit
                                                .requestsRemaining
                                        }{" "}
                                        requests remaining. Will resume
                                        automatically.
                                    </div>
                                )}

                                {/* Progress Bar */}
                                <div className='progress-bar'>
                                    <div
                                        className='progress-fill'
                                        style={{
                                            width: `${
                                                exportState.progress
                                                    .totalPosts > 0
                                                    ? (exportState.progress
                                                          .processedPosts /
                                                          exportState.progress
                                                              .totalPosts) *
                                                      100
                                                    : 0
                                            }%`,
                                        }}
                                    />
                                </div>

                                {/* Errors */}
                                {exportState.progress.errors.length > 0 && (
                                    <details className='error-details'>
                                        <summary>
                                            {exportState.progress.errors.length}{" "}
                                            errors occurred
                                        </summary>
                                        <div className='error-list'>
                                            {exportState.progress.errors
                                                .slice(-10)
                                                .map((err, idx) => (
                                                    <div
                                                        key={idx}
                                                        className='error-item'
                                                    >
                                                        <span>
                                                            {err.message}
                                                        </span>
                                                        {err.postId && (
                                                            <code>
                                                                Post:{" "}
                                                                {err.postId}
                                                            </code>
                                                        )}
                                                    </div>
                                                ))}
                                        </div>
                                    </details>
                                )}

                                {/* Completion */}
                                {exportState.isComplete && (
                                    <div className='export-complete'>
                                        ✅ Export complete! Downloaded{" "}
                                        {exportState.progress.downloadedImages}{" "}
                                        images.
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Export Error */}
                        {exportError && (
                            <div className='error-message'>
                                <p>❌ Export Error: {exportError}</p>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </main>
    );
}

export default App;
