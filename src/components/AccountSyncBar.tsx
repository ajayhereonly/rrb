import React from 'react';
import { Cloud, CloudOff, LogIn, LogOut, AlertCircle, X, CheckCircle2 } from 'lucide-react';
import { useAuthSync } from '../context/AuthSyncContext';

export const AccountSyncBar: React.FC = () => {
  const {
    user,
    authLoading,
    syncing,
    syncError,
    attempts,
    signInWithGoogle,
    signOut,
    clearSyncError,
  } = useAuthSync();

  return (
    <div className="mb-6 space-y-2.5">
      <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        {authLoading ? (
          <div className="text-xs text-slate-500 font-medium">
            Checking account sync status...
          </div>
        ) : user ? (
          <>
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 text-[#1D4ED8] flex items-center justify-center text-xs font-bold shrink-0">
                {(user.displayName || user.email || 'R').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 truncate">
                  <span className="truncate">{user.displayName || 'RRB Aspirant'}</span>
                  <span className="text-slate-300">·</span>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#047857]">
                    {syncing ? (
                      <>
                        <Cloud className="w-3.5 h-3.5" />
                        Syncing...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Cloud Synced
                      </>
                    )}
                  </span>
                </div>
                <p className="text-xs text-slate-500 truncate">
                  {user.email} · {attempts.length} test {attempts.length === 1 ? 'attempt' : 'attempts'} synced across devices
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </>
        ) : (
          <>
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 text-slate-500 flex items-center justify-center shrink-0">
                <CloudOff className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900">
                  Guest Mode · Local Progress Only
                </p>
                <p className="text-xs text-slate-500">
                  Sign in with Google to sync test scores, weakness diagnostics, and your 7-day study checklist across all devices.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-blue-800 transition-colors cursor-pointer shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign in with Google
            </button>
          </>
        )}
      </div>

      {syncError && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>{syncError}</span>
          </div>
          <button
            type="button"
            onClick={clearSyncError}
            className="text-amber-700 hover:text-amber-900 p-0.5 cursor-pointer"
            aria-label="Dismiss sync notice"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
