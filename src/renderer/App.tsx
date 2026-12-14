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
      <div className={view === 'home' ? 'block' : 'hidden'}>
        <HomePage onNavigate={setView} />
      </div>
      <div className={view === 'backup' ? 'block' : 'hidden'}>
        <BackupScanPage />
      </div>
      <div className={view === 'restore' ? 'block' : 'hidden'}>
        <RestorePage
          initialSourcePath={pendingBackupPath}
          onConsumedInitialSource={() => setPendingBackupPath(null)}
        />
      </div>
      {view === 'history' && <RollbackPage onNavigate={setView} />}
    </div>
  );
};
