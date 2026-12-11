import React, { useState } from 'react';
import { AppView, TopBar } from './components/TopBar';
import { BackupScanPage } from './pages/BackupScanPage';
import { HomePage } from './pages/HomePage';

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
      {view === 'home' ? (
        <HomePage onNavigate={setView} lang={lang} />
      ) : (
        <BackupScanPage lang={lang} />
      )}
    </div>
  );
};
