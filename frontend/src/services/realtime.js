import { useEffect, useRef } from 'react';
import { liveAPI } from './api';

export const LIVE_EVENT_NAME = 'foodbridge:live';
export const LIVE_STATUS_EVENT = 'foodbridge:live-status';

let activeSource = null;
let subscriberCount = 0;
let isConnected = false;

function emitStatus(connected) {
  isConnected = connected;
  window.dispatchEvent(new CustomEvent(LIVE_STATUS_EVENT, { detail: { connected } }));
}

export function startLiveStream() {
  subscriberCount += 1;
  if (activeSource) return () => stopLiveStream();

  try {
    const es = new EventSource(liveAPI.streamUrl);
    activeSource = es;

    es.addEventListener('connected', () => {
      emitStatus(true);
    });

    es.addEventListener('foodbridge-event', (event) => {
      emitStatus(true);
      try {
        const data = JSON.parse(event.data);
        window.dispatchEvent(new CustomEvent(LIVE_EVENT_NAME, { detail: data }));
      } catch {
        // ignore malformed payload
      }
    });

    es.onopen = () => emitStatus(true);
    es.onerror = () => emitStatus(false);
  } catch {
    emitStatus(false);
  }

  return () => stopLiveStream();
}

function stopLiveStream() {
  subscriberCount = Math.max(0, subscriberCount - 1);
  if (subscriberCount === 0 && activeSource) {
    activeSource.close();
    activeSource = null;
    emitStatus(false);
  }
}

export function getLiveConnected() {
  return isConnected;
}

export function useLiveRefresh(callback) {
  const cbRef = useRef(callback);
  cbRef.current = callback;

  useEffect(() => {
    const handler = (e) => {
      if (cbRef.current) cbRef.current(e.detail);
    };
    window.addEventListener(LIVE_EVENT_NAME, handler);
    return () => window.removeEventListener(LIVE_EVENT_NAME, handler);
  }, []);
}
