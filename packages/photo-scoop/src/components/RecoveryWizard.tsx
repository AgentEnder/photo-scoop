/**
 * RecoveryWizard Component
 * Wizard for resuming or canceling a partial export
 */

import type { ExportState } from "../types/facebook";
import "./RecoveryWizard.css";

interface RecoveryWizardProps {
    exportState: ExportState;
    onResume: () => Promise<void>;
    onCancel: () => Promise<void>;
}

export function RecoveryWizard({
    exportState,
    onResume,
    onCancel,
}: RecoveryWizardProps) {
    const startDate = new Date(exportState.startTime);
    const lastUpdateDate = new Date(exportState.lastUpdate);
    const totalProgress =
        exportState.progress.totalPosts > 0
            ? (exportState.progress.processedPosts /
                  exportState.progress.totalPosts) *
              100
            : 0;

    return (
        <div className='recovery-container'>
            <div className='recovery-content'>
                <div className='recovery-header'>
                    <h1>⚠️ Incomplete Export Found</h1>
                    <p>
                        We found a partial export from a previous session. Would
                        you like to continue where you left off?
                    </p>
                </div>

                <div className='recovery-body'>
                    <div className='export-summary'>
                        <h3>Export Summary</h3>

                        <div className='summary-grid'>
                            <div className='summary-item'>
                                <span className='summary-label'>Started:</span>
                                <span className='summary-value'>
                                    {startDate.toLocaleString()}
                                </span>
                            </div>

                            <div className='summary-item'>
                                <span className='summary-label'>
                                    Last Updated:
                                </span>
                                <span className='summary-value'>
                                    {lastUpdateDate.toLocaleString()}
                                </span>
                            </div>

                            <div className='summary-item'>
                                <span className='summary-label'>
                                    Save Directory:
                                </span>
                                <code className='summary-value'>
                                    {exportState.config.saveDirectory}
                                </code>
                            </div>

                            <div className='summary-item'>
                                <span className='summary-label'>Progress:</span>
                                <span className='summary-value'>
                                    {Math.round(totalProgress)}%
                                </span>
                            </div>
                        </div>

                        <div className='progress-details'>
                            <div className='progress-bar-large'>
                                <div
                                    className='progress-bar-fill'
                                    style={{ width: `${totalProgress}%` }}
                                />
                            </div>

                            <div className='stats-grid'>
                                <div className='stat-card'>
                                    <div className='stat-number'>
                                        {exportState.progress.processedPosts} /{" "}
                                        {exportState.progress.totalPosts}
                                    </div>
                                    <div className='stat-label'>Posts</div>
                                </div>

                                <div className='stat-card'>
                                    <div className='stat-number'>
                                        {exportState.progress.downloadedImages}{" "}
                                        / {exportState.progress.totalImages}
                                    </div>
                                    <div className='stat-label'>Images</div>
                                </div>

                                {exportState.progress.errors.length > 0 && (
                                    <div className='stat-card error'>
                                        <div className='stat-number'>
                                            {exportState.progress.errors.length}
                                        </div>
                                        <div className='stat-label'>Errors</div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {exportState.progress.errors.length > 0 && (
                            <div className='error-preview'>
                                <strong>Recent Errors:</strong>
                                <ul>
                                    {exportState.progress.errors
                                        .slice(-3)
                                        .map((err, idx) => (
                                            <li key={idx}>{err.message}</li>
                                        ))}
                                </ul>
                            </div>
                        )}
                    </div>
                </div>

                <div className='recovery-footer'>
                    <button onClick={onCancel} className='btn-danger'>
                        Cancel & Start Over
                    </button>

                    <div className='spacer' />

                    <button onClick={onResume} className='btn-primary-large'>
                        Resume Export →
                    </button>
                </div>
            </div>
        </div>
    );
}
