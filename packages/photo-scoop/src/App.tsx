import { useState, useEffect } from "react";
import { useFacebookAuth } from "./hooks/useFacebookAuth";
import { useFacebookFeedExport } from "./hooks/useFacebookFeedExport";
import { MenuBar } from "./components/MenuBar";
import { LoginView } from "./components/LoginView";
import { ImportWizard } from "./components/ImportWizard";
import { RecoveryWizard } from "./components/RecoveryWizard";
import { ExportView } from "./components/ExportView";
import type { ExportConfig } from "./types/facebook";
import "./App.css";

type AppView = "login" | "import-wizard" | "recovery-wizard" | "export-active";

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
    } = useFacebookFeedExport();

    const [currentView, setCurrentView] = useState<AppView>("login");
    const [hasStartedExport, setHasStartedExport] = useState(false);

    // Determine which view to show based on auth and export state
    useEffect(() => {
        if (!authState.isAuthenticated) {
            setCurrentView("login");
            setHasStartedExport(false);
        } else if (canResume && exportState && !isExporting && !hasStartedExport) {
            // Only show recovery wizard if we haven't started an export in this session
            setCurrentView("recovery-wizard");
        } else if (exportState && (isExporting || exportState.isComplete || hasStartedExport)) {
            setCurrentView("export-active");
        } else {
            setCurrentView("import-wizard");
        }
    }, [authState.isAuthenticated, exportState, canResume, isExporting, hasStartedExport]);

    const handleLogin = async () => {
        await login(["public_profile", "email", "user_posts"]);
    };

    const handleStartExport = async (config: ExportConfig) => {
        if (!authState.accessToken) {
            alert("Not authenticated");
            return;
        }
        setHasStartedExport(true);
        await startExport(config, authState.accessToken);
    };

    const handleResumeExport = async () => {
        if (!authState.accessToken) {
            alert("Not authenticated");
            return;
        }
        setHasStartedExport(true);
        await resumeExport(authState.accessToken);
    };

    const handleCancelExport = async () => {
        await cancelExport();
        setHasStartedExport(false);
        setCurrentView("import-wizard");
    };

    // Login view - no menu bar
    if (currentView === "login") {
        return (
            <LoginView
                onLogin={handleLogin}
                isLoading={isLoading}
                error={error}
            />
        );
    }

    // All other views have the menu bar
    return (
        <div className="app-container">
            <MenuBar
                authState={authState}
                onLogout={logout}
            />

            <div className="app-body-full">
                {currentView === "import-wizard" && (
                    <ImportWizard
                        onStart={handleStartExport}
                        onSelectDirectory={selectDirectory}
                    />
                )}

                {currentView === "recovery-wizard" && exportState && (
                    <RecoveryWizard
                        exportState={exportState}
                        onResume={handleResumeExport}
                        onCancel={handleCancelExport}
                    />
                )}

                {currentView === "export-active" && exportState && (
                    <ExportView
                        exportState={exportState}
                        isExporting={isExporting}
                        estimatedTimeRemaining={estimatedTimeRemaining}
                        onPause={pauseExport}
                        onOpenFolder={openExportFolder}
                    />
                )}
            </div>
        </div>
    );
}

export default App;
