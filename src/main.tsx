import { Component, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(err: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: err instanceof Error ? err.message : 'Kutilmagan xatolik.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('BLOCKVERSE ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
          <div className="bv-frame-panel rounded-2xl max-w-md w-full p-6 text-center space-y-4">
            <h1 className="font-display text-xl font-extrabold text-rose-400">
              BLOCKVERSE · Xatolik Yuz Berdi
            </h1>
            <p className="text-xs text-slate-300">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="bv-btn-3d bv-forged-btn rounded-xl bg-cyan-400 text-slate-950 font-bold text-xs px-5 py-2.5 cursor-pointer"
            >
              Sahifani Yangilash
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>,
);
