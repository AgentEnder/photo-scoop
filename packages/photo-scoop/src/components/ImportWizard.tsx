/**
 * ImportWizard Component
 * Multi-step wizard for configuring a new export
 */

import { useState } from "react";
import { DEFAULT_TEMPLATE, AVAILABLE_TOKENS } from "../lib/pathTemplate";
import type { ExportConfig } from "../types/facebook";
import "./ImportWizard.css";

interface ImportWizardProps {
    onStart: (config: ExportConfig) => Promise<void>;
    onSelectDirectory: () => Promise<string | null>;
}

export function ImportWizard({
    onStart,
    onSelectDirectory,
}: ImportWizardProps) {
    const [step, setStep] = useState(1);
    const [saveDirectory, setSaveDirectory] = useState("");
    const [pathTemplate, setPathTemplate] = useState(DEFAULT_TEMPLATE);
    const [showTokens, setShowTokens] = useState(false);
    const [includeFeedPosts, setIncludeFeedPosts] = useState(true);
    const [includePhotos, setIncludePhotos] = useState(false);
    const [includeVideos, setIncludeVideos] = useState(false);
    const [writeExifData, setWriteExifData] = useState(false);
    const [isStarting, setIsStarting] = useState(false);

    const handleSelectDirectory = async () => {
        const dir = await onSelectDirectory();
        if (dir) {
            setSaveDirectory(dir);
        }
    };

    const handleStart = async () => {
        if (!saveDirectory) {
            alert("Please select a save directory");
            return;
        }

        const config: ExportConfig = {
            saveDirectory,
            pathTemplate,
            overwriteExisting: false,
            includeFeedPosts,
            includePhotos,
            includeVideos,
            writeExifData,
        };

        setIsStarting(true);
        try {
            await onStart(config);
        } finally {
            setIsStarting(false);
        }
    };

    const canProceedToStep2 = saveDirectory.length > 0;
    const canStart =
        saveDirectory && (includeFeedPosts || includePhotos || includeVideos);

    return (
        <div className='wizard-container'>
            <div className='wizard-content'>
                <div className='wizard-header'>
                    <h1>New Export</h1>
                    <div className='wizard-steps'>
                        <div className={`step ${step >= 1 ? "active" : ""}`}>
                            1. Location
                        </div>
                        <div className={`step ${step >= 2 ? "active" : ""}`}>
                            2. Options
                        </div>
                        <div className={`step ${step >= 3 ? "active" : ""}`}>
                            3. Review
                        </div>
                    </div>
                </div>

                <div className='wizard-body'>
                    {step === 1 && (
                        <div className='wizard-step'>
                            <h2>Where should we save your photos?</h2>
                            <p className='step-description'>
                                Choose a directory on your computer where
                                downloaded photos will be stored.
                            </p>

                            <div className='form-field'>
                                <label>Save Directory:</label>
                                <div className='directory-select-large'>
                                    <input
                                        type='text'
                                        value={saveDirectory}
                                        readOnly
                                        placeholder='Click Browse to select a folder...'
                                    />
                                    <button
                                        onClick={handleSelectDirectory}
                                        className='btn-primary'
                                    >
                                        Browse
                                    </button>
                                </div>
                            </div>

                            <div className='form-field'>
                                <label>Path Template:</label>
                                <div className='template-input-group'>
                                    <input
                                        type='text'
                                        value={pathTemplate}
                                        onChange={(e) =>
                                            setPathTemplate(e.target.value)
                                        }
                                        placeholder={DEFAULT_TEMPLATE}
                                    />
                                    <button
                                        onClick={() =>
                                            setShowTokens(!showTokens)
                                        }
                                        className='btn-help'
                                        title='Show available tokens'
                                    >
                                        ?
                                    </button>
                                </div>
                                {showTokens && (
                                    <div className='token-help'>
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
                        </div>
                    )}

                    {step === 2 && (
                        <div className='wizard-step'>
                            <h2>What would you like to export?</h2>
                            <p className='step-description'>
                                Select which types of content to download from
                                Facebook.
                            </p>

                            <div className='options-list'>
                                <label className='option-item'>
                                    <input
                                        type='checkbox'
                                        checked={includeFeedPosts}
                                        onChange={(e) =>
                                            setIncludeFeedPosts(
                                                e.target.checked
                                            )
                                        }
                                    />
                                    <div className='option-content'>
                                        <div className='option-title'>
                                            📝 Feed Posts
                                        </div>
                                        <div className='option-description'>
                                            Photos from your Facebook feed
                                            (posts by you, on your timeline, and
                                            where you're tagged)
                                        </div>
                                    </div>
                                </label>

                                <label className='option-item'>
                                    <input
                                        type='checkbox'
                                        checked={includePhotos}
                                        onChange={(e) =>
                                            setIncludePhotos(e.target.checked)
                                        }
                                    />
                                    <div className='option-content'>
                                        <div className='option-title'>
                                            📷 Photos
                                        </div>
                                        <div className='option-description'>
                                            All photos from your Facebook
                                            account (/me/photos endpoint)
                                        </div>
                                    </div>
                                </label>

                                <label className='option-item'>
                                    <input
                                        type='checkbox'
                                        checked={includeVideos}
                                        onChange={(e) =>
                                            setIncludeVideos(e.target.checked)
                                        }
                                    />
                                    <div className='option-content'>
                                        <div className='option-title'>
                                            🎥 Videos
                                        </div>
                                        <div className='option-description'>
                                            All videos from your Facebook
                                            account (/me/videos endpoint)
                                        </div>
                                    </div>
                                </label>

                                <label className='option-item'>
                                    <input
                                        type='checkbox'
                                        checked={writeExifData}
                                        onChange={(e) =>
                                            setWriteExifData(e.target.checked)
                                        }
                                    />
                                    <div className='option-content'>
                                        <div className='option-title'>
                                            🏷️ Write EXIF Data
                                        </div>
                                        <div className='option-description'>
                                            Embed location and date information
                                            into image metadata
                                        </div>
                                    </div>
                                </label>
                            </div>

                            {!canStart && (
                                <div className='warning-message'>
                                    ⚠️ Please select at least one content type
                                    to export
                                </div>
                            )}
                        </div>
                    )}

                    {step === 3 && (
                        <div className='wizard-step'>
                            <h2>Ready to Export</h2>
                            <p className='step-description'>
                                Review your settings and start the export when
                                ready.
                            </p>

                            <div className='review-section'>
                                <div className='review-item'>
                                    <strong>Save Directory:</strong>
                                    <code>{saveDirectory}</code>
                                </div>
                                <div className='review-item'>
                                    <strong>Path Template:</strong>
                                    <code>{pathTemplate}</code>
                                </div>
                                <div className='review-item'>
                                    <strong>Content Types:</strong>
                                    <div className='review-list'>
                                        {includeFeedPosts && (
                                            <span className='badge'>
                                                📝 Feed Posts
                                            </span>
                                        )}
                                        {includePhotos && (
                                            <span className='badge'>
                                                📷 Photos
                                            </span>
                                        )}
                                        {includeVideos && (
                                            <span className='badge'>
                                                🎥 Videos
                                            </span>
                                        )}
                                    </div>
                                </div>
                                <div className='review-item'>
                                    <strong>Options:</strong>
                                    <div className='review-list'>
                                        {writeExifData && (
                                            <span className='badge'>
                                                🏷️ EXIF Data
                                            </span>
                                        )}
                                        {!writeExifData && (
                                            <span className='badge-muted'>
                                                No EXIF data
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <div className='wizard-footer'>
                    {step > 1 && (
                        <button
                            onClick={() => setStep(step - 1)}
                            className='btn-secondary'
                            disabled={isStarting}
                        >
                            ← Back
                        </button>
                    )}

                    <div className='spacer' />

                    {step < 3 && (
                        <button
                            onClick={() => setStep(step + 1)}
                            className='btn-primary'
                            disabled={
                                (step === 1 && !canProceedToStep2) ||
                                (step === 2 && !canStart)
                            }
                        >
                            Next →
                        </button>
                    )}

                    {step === 3 && (
                        <button
                            onClick={handleStart}
                            className='btn-success'
                            disabled={isStarting || !canStart}
                        >
                            {isStarting ? "Starting Export..." : "Start Export"}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
