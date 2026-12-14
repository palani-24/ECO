/**
 * Offline sync helpers for EcoReward.
 * Stores failed/queued pickup requests locally and replays them when online.
 */

const OFFLINE_QUEUE_KEY = 'ecoreward_offline_pickups';

const safeParse = (raw, fallback) => {
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
};

const readQueue = () => safeParse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]', []);
const writeQueue = (items) => localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(items));

const notifyQueueChange = () => {
  try {
    window.dispatchEvent(new CustomEvent('ecoreward:offline-queue-changed', {
      detail: { count: readQueue().length }
    }));
  } catch {
    // no-op
  }
};

export const saveOfflinePickup = (pickupData) => {
  try {
    const existing = readQueue();
    const item = {
      ...pickupData,
      offlineId: `off-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      savedAt: new Date().toISOString(),
      syncStatus: 'queued'
    };
    existing.push(item);
    writeQueue(existing);
    notifyQueueChange();
    return item;
  } catch (e) {
    console.error('Failed to save offline pickup:', e);
    return null;
  }
};

export const getOfflineQueue = () => {
  const items = readQueue();
  return Array.isArray(items) ? items : [];
};

export const getOfflineQueueCount = () => getOfflineQueue().length;

export const removeOfflinePickup = (offlineId) => {
  const next = getOfflineQueue().filter((item) => item.offlineId !== offlineId);
  writeQueue(next);
  notifyQueueChange();
  return next;
};

export const clearOfflineQueue = () => {
  localStorage.removeItem(OFFLINE_QUEUE_KEY);
  notifyQueueChange();
};

export const isOfflineError = (err) => {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  if (!err) return false;
  // Axios network errors usually have no response
  return !err.response && (err.code === 'ERR_NETWORK' || err.message === 'Network Error' || /network/i.test(err.message || ''));
};

let syncInFlight = false;

export const syncOfflineQueue = async (api, addToast, { silent = false } = {}) => {
  if (syncInFlight) return { synced: 0, remaining: getOfflineQueueCount() };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { synced: 0, remaining: getOfflineQueueCount() };
  }

  const queue = getOfflineQueue();
  if (queue.length === 0) return { synced: 0, remaining: 0 };

  syncInFlight = true;
  try {
    if (!silent && addToast) addToast(`📡 Reconnected! Syncing ${queue.length} offline pickup request(s)...`, 'info', 'Auto-Syncing');

    let syncedCount = 0;
    const remaining = [];

    for (const item of queue) {
      const { offlineId, savedAt, syncStatus, ...payload } = item;
      try {
        await api.post('/user/pickups', payload);
        syncedCount++;
      } catch (err) {
        // Keep item for retry when it's still a network issue; drop only obvious validation failures.
        const status = err?.response?.status;
        if (!status || status >= 500 || isOfflineError(err)) {
          remaining.push(item);
        } else {
          console.warn('Dropping invalid offline pickup during sync:', status, err?.response?.data?.message);
        }
      }
    }

    writeQueue(remaining);
    notifyQueueChange();

    if (syncedCount > 0 && addToast) {
      addToast(`✅ Successfully synced ${syncedCount} offline pickup request(s)!`, 'success', 'Sync Completed');
    }
    if (remaining.length > 0 && !silent && addToast) {
      addToast(`${remaining.length} offline request(s) still pending sync.`, 'info', 'Sync Pending');
    }

    return { synced: syncedCount, remaining: remaining.length };
  } finally {
    syncInFlight = false;
  }
};

export const initOfflineAutoSync = (api, addToast) => {
  const handler = () => { void syncOfflineQueue(api, addToast); };
  window.addEventListener('online', handler);

  // Try once on startup (in case items were queued earlier).
  if (typeof navigator === 'undefined' || navigator.onLine !== false) {
    setTimeout(() => { void syncOfflineQueue(api, addToast, { silent: true }); }, 1500);
  }

  return () => window.removeEventListener('online', handler);
};
