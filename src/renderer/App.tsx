import React, { useEffect, useState } from 'react';
import { AppView, TopBar } from './components/TopBar';
import { BackupScanPage } from './pages/BackupScanPage';
import { HomePage } from './pages/HomePage';
import { RestorePage } from './pages/RestorePage';
import { RollbackPage } from './pages/RollbackPage';

export const App: React.FC = () => {
  const [view, setView] = useState<AppView>('home');
  const [pendingBackupPath, setPendingBackupPath] = useState<string | null>(null);

  useEffect(() => {
    void window.maeApi.consumePendingBackupFile().then((file) => {
      if (file) {
        setPendingBackupPath(file);
        setView('restore');
      }
    });
    return window.maeApi.onOpenBackupFile((file) => {
      setPendingBackupPath(file);
      setView('restore');
    });
  }, []);

  return (
    <div className="min-h-dvh bg-spectrum-canvas text-spectrum-text-primary">
      <TopBar currentView={view} onNavigate={setView} />
      {view === 'home' && <HomePage onNavigate={setView} />}
      {view === 'backup' && <BackupScanPage />}
      {view === 'restore' && (
        <RestorePage
          initialSourcePath={pendingBackupPath}
          onConsumedInitialSource={() => setPendingBackupPath(null)}
        />
      )}
      {view === 'history' && <RollbackPage onNavigate={setView} />}
    </div>
  );
};
