import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { Filters, Selection } from '../lib/filters';
import { CategoryType } from '../types/categories';

/** The room is a list of these. Every phone reads the list and works out the matches itself. */
export type RoomEvent =
  | { type: 'join'; id: string; name: string }
  | { type: 'swipe'; id: string; item: string; liked: boolean }
  /** Everyone in the room swipes on the same cards, so the newest filter counts for all */
  | { type: 'filter'; category: CategoryType; selection: Selection };

export interface RoomLink {
  url: string;
  code: string;
}

interface Transport {
  read: (from: number) => Promise<RoomEvent[]>;
  add: (event: RoomEvent) => Promise<unknown>;
}

interface WifiRoomPlugin {
  start: () => Promise<RoomLink>;
  stop: () => Promise<void>;
  read: (options: { from: number }) => Promise<{ events: string }>;
  add: (options: { event: string }) => Promise<void>;
}

/** Runs in the Android app only, see RoomServer.java. */
export const hostPlugin = registerPlugin<WifiRoomPlugin>('WifiRoom');

export const canHost = Capacitor.isNativePlatform();
/** An app built without Firebase settings has no online mode. */
export const wifiOnly = canHost && !import.meta.env.VITE_FIREBASE_API_KEY;
/** The page was opened from someone's room, not from the website or the app. */
export const isGuest = 'wifiRoom' in window;

const host: Transport = {
  read: async (from) => JSON.parse((await hostPlugin.read({ from })).events),
  add: (event) => hostPlugin.add({ event: JSON.stringify(event) }),
};

const guest = (code: string): Transport => {
  const call = async (from: number, body?: string) => {
    const response = await fetch(`/events?code=${encodeURIComponent(code)}&from=${from}`, {
      method: body ? 'POST' : 'GET',
      body,
      signal: 'timeout' in AbortSignal ? AbortSignal.timeout(5000) : undefined,
    });
    if (!response.ok) throw new Error(String(response.status));
    return response.json();
  };
  // Adding also answers with events; asking for none keeps that answer short
  return { read: (from) => call(from), add: (event) => call(1e6, JSON.stringify(event)) };
};

export const checkCode = (code: string) => guest(code).read(1e6);

/** Who I am in this room. Survives a reload, not a closed tab. */
function myId(code: string) {
  const key = `wifi-room-${code}`;
  const id = sessionStorage.getItem(key) ?? Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => n.toString(16)).join('');
  sessionStorage.setItem(key, id);
  return id;
}

export function useRoom(code: string) {
  const me = useMemo(() => myId(code), [code]);
  const [events, setEvents] = useState<RoomEvent[] | null>(null);
  const [waiting, setWaiting] = useState<RoomEvent[]>([]);
  const [lost, setLost] = useState(false);
  const outbox = useRef<RoomEvent[]>([]);

  useEffect(() => {
    const room = canHost ? host : guest(code);
    let known = 0;
    let failures = 0;
    let timer = 0;
    let stopped = false;

    const sync = async () => {
      try {
        const sent = [...outbox.current];
        for (const event of sent) {
          await room.add(event);
          outbox.current.shift();
        }
        const fresh = await room.read(known);
        if (stopped) return;
        failures = 0;
        setLost(false);
        if (fresh.length || !known) setEvents((all) => [...(all ?? []), ...fresh]);
        known += fresh.length;
        if (sent.length) setWaiting([...outbox.current]);
      } catch {
        failures += 1;
        if (failures > 3) setLost(true);
      }
      if (!stopped) timer = window.setTimeout(sync, 800);
    };
    sync();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [code]);

  const add = useCallback((event: RoomEvent) => {
    outbox.current.push(event);
    setWaiting([...outbox.current]);
  }, []);

  const state = useMemo(() => {
    const names = new Map<string, string>();
    const swipes = new Map<string, Map<string, boolean>>(); // item, then person
    const filters: Filters = {};
    for (const event of [...(events ?? []), ...waiting]) {
      if (event.type === 'join') names.set(event.id, String(event.name).slice(0, 30));
      if (event.type === 'swipe') {
        if (!swipes.has(event.item)) swipes.set(event.item, new Map());
        swipes.get(event.item)!.set(event.id, event.liked === true);
      }
      if (event.type === 'filter') filters[event.category] = event.selection;
    }
    return { names, swipes, filters };
  }, [events, waiting]);

  return { me, ready: events !== null, lost, add, ...state };
}
