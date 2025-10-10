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

    const getStatusText = (status: DownloadItem["status"]) => {
        switch (status) {
            case "pending":
                return "Pending";
            case "downloading":
                return "Downloading";
            case "complete":
                return "Complete";
            case "error":
                return "Error";
        }
    };

    const formatTimestamp = (timestamp: number) => {
        const date = new Date(timestamp);
        return date.toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit',
            second: '2-digit'
        });
    };

    const formatFileSize = (path: string) => {
        // Extract file extension from path
        const ext = path.split('.').pop()?.toUpperCase() || 'N/A';
        return ext;
    };

    if (items.length === 0) {
        return (
            <div className='download-table-container'>
                <div className='download-table-header'>
                    <h3>Downloads</h3>
                    <div className='download-table-stats'>
                        <span className='stat-badge'>0 items</span>
                    </div>
                </div>
                <div className='download-table-empty'>
                    <p>No downloads yet. Start an export to see progress here.</p>
                </div>
            </div>
        );
    }

    return (
        <div className='download-table-container'>
            <div className='download-table-header'>
                <h3>Downloads ({items.length} items)</h3>
                <div className='download-table-stats'>
                    <span className='stat-badge complete'>
                        ✅ {items.filter((i) => i.status === "complete").length}
                    </span>
                    <span className='stat-badge downloading'>
                        ⬇️ {items.filter((i) => i.status === "downloading").length}
                    </span>
                    <span className='stat-badge pending'>
                        ⏳ {items.filter((i) => i.status === "pending").length}
                    </span>
                    <span className='stat-badge error'>
                        ❌ {items.filter((i) => i.status === "error").length}
                    </span>
                </div>
            </div>
            
            <div className='download-table-wrapper'>
                <table className='download-table'>
                    <thead>
                        <tr>
                            <th className='col-status'>Status</th>
                            <th className='col-type'>Type</th>
                            <th className='col-filename'>Filename</th>
                            <th className='col-format'>Format</th>
                            <th className='col-time'>Time</th>
                            <th className='col-post'>Post ID</th>
                            <th className='col-progress'>Progress</th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((item) => (
                            <tr
                                key={item.id}
                                className={`table-row status-${item.status}`}
                                title={item.destinationPath}
                            >
                                <td className='col-status'>
                                    <span className='status-cell'>
                                        <span className='status-icon'>
                                            {getStatusIcon(item.status)}
                                        </span>
                                        <span className='status-text'>
                                            {getStatusText(item.status)}
                                        </span>
                                    </span>
                                </td>
                                <td className='col-type'>
                                    <span className='type-icon'>
                                        {item.type === "photo" ? "📷" : "🎥"}
                                    </span>
                                    <span className='type-text'>
                                        {item.type === "photo" ? "Photo" : "Video"}
                                    </span>
                                </td>
                                <td className='col-filename' title={item.fileName}>
                                    {item.fileName}
                                </td>
                                <td className='col-format'>
                                    {formatFileSize(item.destinationPath)}
                                </td>
                                <td className='col-time'>
                                    {formatTimestamp(item.timestamp)}
                                </td>
                                <td className='col-post' title={item.postId}>
                                    {item.postId ? item.postId.substring(0, 12) + '...' : 'N/A'}
                                </td>
                                <td className='col-progress'>
                                    {item.status === "downloading" && item.progress ? (
                                        <div className='progress-bar-container'>
                                            <div className='progress-bar-bg'>
                                                <div
                                                    className='progress-bar-fill'
                                                    style={{ width: `${item.progress}%` }}
                                                />
                                            </div>
                                            <span className='progress-text'>
                                                {item.progress}%
                                            </span>
                                        </div>
                                    ) : item.status === "error" && item.error ? (
                                        <span className='error-text' title={item.error}>
                                            {item.error.substring(0, 20)}
                                            {item.error.length > 20 ? '...' : ''}
                                        </span>
                                    ) : item.status === "complete" ? (
                                        <span className='complete-text'>Done</span>
                                    ) : (
                                        <span className='pending-text'>Waiting</span>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
