/**
 * ExportView Component
 * Main view showing active export progress with download grid
 */

import { DownloadStatusGrid } from "./DownloadStatusGrid";
import type { ExportState } from "../types/facebook";
import "./ExportView.css";

interface ExportViewProps {
    exportState: ExportState;
    isExporting: boolean;
    estimatedTimeRemaining: string;
    onPause: () => void;
    onOpenFolder: () => Promise<void>;
}

export function ExportView({
    exportState,
    isExporting,
    estimatedTimeRemaining,
    onPause,
    onOpenFolder,
}: ExportViewProps) {
    const totalProgress =
        exportState.progress.totalPosts > 0
            ? (exportState.progress.processedPosts /
                  exportState.progress.totalPosts) *
              100
            : 0;

    return (
        <div className='export-view'>
            {/* Sidebar with stats and controls */}
            <aside className='export-sidebar'>
                <div className='sidebar-section'>
                    <h3>Export Progress</h3>

                    <div className='progress-circle-container'>
                        <svg className='progress-circle' viewBox='0 0 120 120'>
                            <circle
                                className='progress-circle-bg'
                                cx='60'
                                cy='60'
                                r='54'
                            />
                            <circle
                                className='progress-circle-fg'
                                cx='60'
                                cy='60'
                                r='54'
                                style={{
                                    strokeDashoffset: `${
                                        339 - (339 * totalProgress) / 100
                                    }`,
                                }}
                            />
                            <text
                                x='60'
                                y='60'
                                className='progress-circle-text'
                                textAnchor='middle'
                                dominantBaseline='middle'
                            >
                                {Math.round(totalProgress)}%
                            </text>
                        </svg>
                    </div>

                    <div className='stats-list'>
                        <div className='stat-row'>
                            <span className='stat-label'>Posts:</span>
                            <span className='stat-value'>
                                {exportState.progress.processedPosts} /{" "}
                                {exportState.progress.totalPosts}
                            </span>
                        </div>

                        <div className='stat-row'>
                            <span className='stat-label'>Images:</span>
                            <span className='stat-value'>
                                {exportState.progress.downloadedImages} /{" "}
                                {exportState.progress.totalImages}
                            </span>
                        </div>

                        <div className='stat-row'>
                            <span className='stat-label'>Time Left:</span>
                            <span className='stat-value'>
                                {estimatedTimeRemaining}
                            </span>
                        </div>

                        {exportState.progress.errors.length > 0 && (
                            <div className='stat-row error'>
                                <span className='stat-label'>Errors:</span>
                                <span className='stat-value'>
                                    {exportState.progress.errors.length}
                                </span>
                            </div>
                        )}
                    </div>
                </div>

                <div className='sidebar-section'>
                    <h3>Actions</h3>
                    <div className='action-buttons'>
                        {isExporting ? (
                            <button
                                onClick={onPause}
                                className='btn-action pause'
                            >
                                ⏸ Pause Export
                            </button>
                        ) : exportState.isComplete ? (
                            <button
                                onClick={onOpenFolder}
                                className='btn-action primary'
                            >
                                📂 Open Folder
                            </button>
                        ) : null}

                        <button
                            onClick={onOpenFolder}
                            className='btn-action secondary'
                            disabled={isExporting}
                        >
                            📁 View Files
                        </button>
                    </div>
                </div>

                {exportState.progress.currentPost && isExporting && (
                    <div className='sidebar-section'>
                        <h3>Current Activity</h3>
                        <div className='current-activity'>
                            <div className='activity-indicator'>
                                <div className='spinner' />
                            </div>
                            <p className='activity-text'>
                                {exportState.progress.currentPost.substring(
                                    0,
                                    120
                                )}
                                {exportState.progress.currentPost.length > 120
                                    ? "..."
                                    : ""}
                            </p>
                        </div>
                    </div>
                )}

                {exportState.rateLimit.isLimited && (
                    <div className='sidebar-section'>
                        <div className='rate-limit-notice'>
                            <div className='notice-icon'>⚠️</div>
                            <div className='notice-content'>
                                <strong>Rate Limited</strong>
                                <p>
                                    {exportState.rateLimit.requestsRemaining}{" "}
                                    requests remaining. Export will
                                    automatically resume.
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {exportState.isComplete && (
                    <div className='sidebar-section'>
                        <div className='completion-notice'>
                            <div className='completion-icon'>✅</div>
                            <div className='completion-content'>
                                <strong>Export Complete!</strong>
                                <p>
                                    Downloaded{" "}
                                    {exportState.progress.downloadedImages}{" "}
                                    images successfully.
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </aside>

            {/* Main content area with download grid */}
            <main className='export-main'>
                <DownloadStatusGrid items={exportState.downloadItems || []} />
            </main>
        </div>
    );
}
