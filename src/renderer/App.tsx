import React, { useState } from 'react';
import { AppView, TopBar } from './components/TopBar';
import { BackupScanPage } from './pages/BackupScanPage';
import { HomePage } from './pages/HomePage';
import { RestorePage } from './pages/RestorePage';
import { RollbackPage } from './pages/RollbackPage';

export const App: React.FC = () => {
  const [view, setView] = useState<AppView>('home');
  const [lang, setLang] = useState<'pt-BR' | 'en-US'>('pt-BR');

  return (
    <div className="min-h-screen bg-spectrum-canvas text-[#F5F5F5]">
      <TopBar
        currentView={view}
        onNavigate={setView}
        lang={lang}
        onToggleLang={setLang}
      />
      {view === 'home' && <HomePage onNavigate={setView} lang={lang} />}
      {view === 'backup' && <BackupScanPage lang={lang} />}
      {view === 'restore' && <RestorePage lang={lang} />}
      {view === 'rollback' && <RollbackPage lang={lang} />}
    </div>
  );
};
