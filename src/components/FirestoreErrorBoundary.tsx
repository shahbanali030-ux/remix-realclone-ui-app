import React from 'react';
import firebaseConfig from '../../firebase-applet-config.json';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class FirestoreErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const raw = error instanceof Error ? error.message : String(error);
    return { hasError: true, errorMessage: raw };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo) {
    console.error('Application Error Boundary caught error:', error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let friendlyTitle = 'Cloud Connection Notice';
    let friendlyDetail = 'Something unexpected occurred while syncing your account data.';
    const raw = this.state.errorMessage || '';

    try {
      const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
      if (parsed && parsed.error) {
        if (parsed.error.includes('Quota exceeded')) {
          friendlyTitle = 'Daily Cloud Quota Reached';
          friendlyDetail =
            'The free daily Firestore quota has been reached and will automatically reset tomorrow.';
        } else if (parsed.error.includes('Missing or insufficient permissions')) {
          friendlyTitle = 'Account Security Verification';
          friendlyDetail = `Permission check blocked ${parsed.operationType || 'request'} on ${
            parsed.path || 'cloud resource'
          }. Please sign in again.`;
        } else {
          friendlyDetail = parsed.error;
        }
      }
    } catch {
      if (raw.includes('Quota exceeded')) {
        friendlyTitle = 'Daily Cloud Quota Reached';
        friendlyDetail =
          'The free daily Firestore quota has been reached and will automatically reset tomorrow.';
      } else if (raw) {
        friendlyDetail = raw.slice(0, 180);
      }
    }

    const isFreeReadQuota = raw.includes(
      "Quota exceeded for quota metric 'Free daily read units per project (free tier database)'"
    );
    const upgradeUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/databases/${firebaseConfig.firestoreDatabaseId}/data?openUpgradeDialog=true`;

    return (
      <div className="h-[100dvh] w-full bg-[#07030F] text-white flex items-center justify-center p-5">
        <div className="w-full max-w-[360px] rounded-3xl bg-[#120826] border border-[#60A5FA]/50 p-5 text-center space-y-3.5 shadow-2xl">
          <div className="text-3xl">🛡️</div>
          <h2 className="text-base font-black text-[#BAE6FD]">{friendlyTitle}</h2>
          <p className="text-xs text-white/75 leading-relaxed break-words">{friendlyDetail}</p>
          {isFreeReadQuota && (
            <a
              href={upgradeUrl}
              target="_blank"
              rel="noreferrer"
              className="block w-full py-2 rounded-xl bg-amber-400 text-black text-xs font-black"
            >
              View Database Quota in Firebase Console
            </a>
          )}
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, errorMessage: '' });
              window.location.reload();
            }}
            className="w-full py-2.5 rounded-full bg-gradient-to-r from-[#1E3A8A] via-[#2563EB] to-[#4F46E5] border border-[#93C5FD]/70 text-xs font-extrabold text-white cursor-pointer"
          >
            Reload &amp; Reconnect
          </button>
        </div>
      </div>
    );
  }
}
