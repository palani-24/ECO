import React, { useEffect, useState } from 'react';
import { FaWifi, FaCloudUploadAlt, FaSyncAlt } from 'react-icons/fa';
import api from '../utils/api';
import { getOfflineQueueCount, syncOfflineQueue } from '../utils/offlineSync';
import { useToast } from '../context/ToastContext';

const OfflineSyncBanner = () => {
  const { addToast } = useToast();
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  const [pending, setPending] = useState(getOfflineQueueCount());
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const refresh = () => setPending(getOfflineQueueCount());
    const onOnline = () => { setOnline(true); refresh(); };
    const onOffline = () => { setOnline(false); refresh(); };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('ecoreward:offline-queue-changed', refresh);
    refresh();
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('ecoreward:offline-queue-changed', refresh);
    };
  }, []);

  const handleSync = async () => {
    if (syncing || !online) return;
    setSyncing(true);
    try {
      await syncOfflineQueue(api, addToast);
      setPending(getOfflineQueueCount());
    } finally {
      setSyncing(false);
    }
  };

  if (online && pending === 0) return null;

  return (
    <div className="fixed top-2 left-1/2 -translate-x-1/2 z-[120] w-[calc(100%-1.5rem)] max-w-xl pointer-events-none">
      <div className={`pointer-events-auto rounded-2xl border px-3 py-2 shadow-lg backdrop-blur-md flex items-center justify-between gap-3 ${online ? 'bg-amber-50/95 border-amber-200 text-amber-900' : 'bg-slate-900/95 border-slate-700 text-white'}`}>
        <div className="flex items-center gap-2 min-w-0">
          <div className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 ${online ? 'bg-amber-100 text-amber-700' : 'bg-slate-800 text-emerald-300'}`}>
            {online ? <FaCloudUploadAlt /> : <FaWifi className="opacity-80" />}
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-black leading-tight">
              {online ? 'Offline sync pending' : 'Offline mode active'}
            </p>
            <p className={`text-[10px] leading-tight truncate ${online ? 'text-amber-700/90' : 'text-slate-300'}`}>
              {online
                ? `${pending} pickup request(s) waiting to sync.`
                : `No internet. You can still book pickups; ${pending} queued.`}
            </p>
          </div>
        </div>
        {online && pending > 0 && (
          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-600 text-white text-[10px] font-black hover:bg-amber-500 disabled:opacity-60"
          >
            <FaSyncAlt className={syncing ? 'animate-spin' : ''} />
            <span>{syncing ? 'Syncing' : 'Sync now'}</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default OfflineSyncBanner;
