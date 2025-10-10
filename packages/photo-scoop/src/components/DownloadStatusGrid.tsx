/**
 * Download Status Grid Component
 * Displays a grid of all download items with their current status
 */

import type { DownloadItem } from "../types/facebook";
import "./DownloadStatusGrid.css";

interface DownloadStatusGridProps {
    items: DownloadItem[];
}

export function DownloadStatusGrid({ items }: DownloadStatusGridProps) {
    if (items.length === 0) {
        return (
            <div className='download-grid-empty'>
                <p>No downloads yet. Start an export to see progress here.</p>
            </div>
        );
    }

    const getStatusIcon = (status: DownloadItem["status"]) => {
        switch (status) {
            case "pending":
                return "⏳";
            case "downloading":
                return "⬇️";
            case "complete":
                return "✅";
            case "error":
                return "❌";
        }
    };

    const getStatusClass = (status: DownloadItem["status"]) => {
        return `download-item-${status}`;
    };

    return (
        <div className='download-grid-container'>
            <div className='download-grid-header'>
                <h3>Download Status ({items.length} items)</h3>
                <div className='download-grid-stats'>
                    <span className='stat-badge complete'>
                        ✅ {items.filter((i) => i.status === "complete").length}
                    </span>
                    <span className='stat-badge downloading'>
                        ⬇️{" "}
                        {items.filter((i) => i.status === "downloading").length}
                    </span>
                    <span className='stat-badge pending'>
                        ⏳ {items.filter((i) => i.status === "pending").length}
                    </span>
                    <span className='stat-badge error'>
                        ❌ {items.filter((i) => i.status === "error").length}
                    </span>
                </div>
            </div>
            <div className='download-grid'>
                {items.map((item) => (
                    <div
                        key={item.id}
                        className={`download-item ${getStatusClass(
                            item.status
                        )}`}
                        title={item.destinationPath}
                    >
                        <div className='download-item-header'>
                            <span className='download-item-icon'>
                                {getStatusIcon(item.status)}
                            </span>
                            <span className='download-item-type'>
                                {item.type === "photo" ? "📷" : "🎥"}
                            </span>
                        </div>
                        <div className='download-item-name'>
                            {item.fileName}
                        </div>
                        {item.status === "downloading" && item.progress && (
                            <div className='download-item-progress'>
                                <div
                                    className='download-item-progress-bar'
                                    style={{ width: `${item.progress}%` }}
                                />
                            </div>
                        )}
                        {item.status === "error" && item.error && (
                            <div
                                className='download-item-error'
                                title={item.error}
                            >
                                {item.error.length > 30
                                    ? item.error.substring(0, 30) + "..."
                                    : item.error}
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}
