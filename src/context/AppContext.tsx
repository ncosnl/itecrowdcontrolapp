import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, darkColors, lightColors } from '@/theme/colors';
import {
  AREAS,
  Area,
  AreaCategory,
  buildVisitPlan,
  CrowdCheckIn,
  currentHourIndex,
  dateAtManilaHour,
  formatHourNumber,
  formatManilaTime,
  isMallOpen,
  RoutePlanResult,
  simulateAreas,
  simulatePulse,
  trendHoursFor,
} from '@/data/areas';
import { AiTurn, askCrowdAiWithMeta, isLiveAiConfigured } from '@/services/ai';
import {
  cancelAreaWatchNotificationAsync,
  cancelVisitReminderAsync,
  getCurrentPushStatus,
  PushStatus,
  registerForMobilePushAsync,
  scheduleAreaWatchNotificationAsync,
  scheduleVisitReminderAsync,
} from '@/services/notifications';

export type ThemeMode = 'light' | 'dark';
export type Timeframe = 'today' | 'weekend';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  time: string;
}

interface AppContextValue {
  hydrated: boolean;
  theme: ThemeMode;
  colors: Colors;
  toggleTheme: () => void;
  selectedAreaId: string;
  selectedArea: Area;
  selectArea: (id: string) => void;
  categoryFilter: AreaCategory | 'All';
  setCategoryFilter: (value: AreaCategory | 'All') => void;
  timeframe: Timeframe;
  setTimeframe: (value: Timeframe) => void;
  alerts: string[];
  toggleAlert: (id: string) => void;
  areas: Area[];
  pulse: ReturnType<typeof simulatePulse>;
  lastUpdated: string;
  isOpen: boolean;
  currentHourIdx: number;
  realHourIdx: number;
  trendHours: string[];
  previewHour: number | null;
  setPreviewHour: (hour: number | null) => void;
  // Visit Planner
  plannedIds: string[];
  togglePlanStop: (id: string) => void;
  setPlannedStops: (ids: string[]) => void;
  clearPlan: () => void;
  planStartHour: number;
  setPlanStartHour: (h: number) => void;
  optimizePlan: boolean;
  setOptimizePlan: (v: boolean) => void;
  routePlan: RoutePlanResult;
  // Community Crowd Check-Ins
  checkIns: CrowdCheckIn[];
  submitCheckIn: (areaId: string, feeling: 'quiet' | 'mod' | 'busy', zoneId?: string) => boolean;
  // Native Mobile Push Notifications (prompts automatically once on first install)
  pushStatus: PushStatus;
  expoPushToken: string | null;
  promptPushOnFirstInstall: () => Promise<void>;
  // Strictly Live AI
  aiConfigured: boolean;
  aiError: string | null;
  dismissAiError: () => void;
  chat: ChatMessage[];
  typing: boolean;
  sendChat: (text: string) => void;
  retryLastChat: () => void;
  clearChat: () => void;
  restoreChat: (previous: ChatMessage[]) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const STORAGE = {
  theme: 'crowd-control-theme',
  area: 'crowd-control-area',
  alerts: 'crowd-control-alerts',
  plan: 'crowd-control-plan',
  checkins: 'crowd-control-checkins',
  pushToken: 'crowd-control-push-token',
  pushPrompted: 'crowd-control-push-prompted',
  chat: 'crowd-control-chat',
  oldChats: 'crowd-control-chats',
};

function stripLegacyGreetings(messages: ChatMessage[]): ChatMessage[] {
  return messages.filter((m) => !m.id.startsWith('cc-greeting'));
}

function safeParseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const CHECKIN_COOLDOWN_MS = 15 * 60 * 1000;
const MAX_CHAT_INPUT_CHARS = 300;
const MAX_PERSISTED_CHAT_CHARS = 1000;
const VALID_FEELINGS = new Set<CrowdCheckIn['feeling']>(['quiet', 'mod', 'busy']);

function isValidChatMessage(m: unknown): m is ChatMessage {
  return (
    Boolean(m) &&
    typeof m === 'object' &&
    typeof (m as ChatMessage).id === 'string' &&
    ((m as ChatMessage).sender === 'user' || (m as ChatMessage).sender === 'assistant') &&
    typeof (m as ChatMessage).text === 'string' &&
    (m as ChatMessage).text.length <= MAX_PERSISTED_CHAT_CHARS &&
    typeof (m as ChatMessage).time === 'string'
  );
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [selectedAreaId, setSelectedAreaId] = useState('food-court');
  const [categoryFilter, setCategoryFilter] = useState<AreaCategory | 'All'>('All');
  const [timeframe, setTimeframe] = useState<Timeframe>('today');
  const [alerts, setAlerts] = useState<string[]>([]);
  const [plannedIds, setPlannedIds] = useState<string[]>([
    'parking',
    'food-court',
    'supermarket',
  ]);
  const [planStartHour, setPlanStartHour] = useState<number>(13);
  const [optimizePlan, setOptimizePlan] = useState<boolean>(true);
  const [checkIns, setCheckIns] = useState<CrowdCheckIn[]>([]);
  const [pushStatus, setPushStatus] = useState<PushStatus>('idle');
  const expoPushToken: string | null = null;
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [typing, setTyping] = useState(false);
  const [previewHour, setPreviewHour] = useState<number | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const hasPromptedPushRef = useRef(false);
  const lastReminderKeyRef = useRef<string | null>(null);
  const chatEpochRef = useRef(0);
  const aiConfigured = isLiveAiConfigured();

  useEffect(() => {
    (async () => {
      try {
        const values = await AsyncStorage.multiGet([
          STORAGE.theme,
          STORAGE.area,
          STORAGE.alerts,
          STORAGE.plan,
          STORAGE.checkins,
          STORAGE.pushToken,
          STORAGE.pushPrompted,
          STORAGE.chat,
          STORAGE.oldChats,
        ]);
        if (values[0][1] === 'dark' || values[0][1] === 'light') setTheme(values[0][1] as ThemeMode);
        const savedArea = values[1][1];
        if (savedArea && AREAS.some((a) => a.id === savedArea)) setSelectedAreaId(savedArea);

        const parsedAlerts = safeParseJson<unknown>(values[2][1], null);
        if (Array.isArray(parsedAlerts)) {
          const validAlerts = Array.from(
            new Set(
              parsedAlerts.filter(
                (x): x is string => typeof x === 'string' && AREAS.some((a) => a.id === x),
              ),
            ),
          ).slice(0, AREAS.length);
          setAlerts(validAlerts);
        }

        const parsedPlan = safeParseJson<unknown>(values[3][1], null);
        if (Array.isArray(parsedPlan)) {
          const validPlan = Array.from(
            new Set(
              parsedPlan.filter(
                (x): x is string => typeof x === 'string' && AREAS.some((a) => a.id === x),
              ),
            ),
          ).slice(0, 5);
          setPlannedIds(validPlan);
        }

        const parsedCheckIns = safeParseJson<unknown>(values[4][1], null);
        if (Array.isArray(parsedCheckIns)) {
          const nowMs = Date.now();
          const validCheckIns: CrowdCheckIn[] = [];
          for (const raw of parsedCheckIns) {
            if (!raw || typeof raw !== 'object') continue;
            const c = raw as Partial<CrowdCheckIn>;
            if (typeof c.id !== 'string' || !c.id) continue;
            if (typeof c.areaId !== 'string') continue;
            const matchedArea = AREAS.find((a) => a.id === c.areaId);
            if (!matchedArea) continue;
            if (!c.feeling || !VALID_FEELINGS.has(c.feeling)) continue;
            if (
              typeof c.timestamp !== 'number' ||
              !Number.isFinite(c.timestamp) ||
              c.timestamp > nowMs
            ) {
              continue;
            }
            const safeTime = typeof c.time === 'string' ? c.time.slice(0, 24) : formatManilaTime();
            validCheckIns.push({
              id: c.id,
              areaId: matchedArea.id,
              areaName: matchedArea.name,
              zoneId: typeof c.zoneId === 'string' ? c.zoneId : undefined,
              feeling: c.feeling,
              time: safeTime,
              timestamp: c.timestamp,
            });
            if (validCheckIns.length >= 20) break;
          }
          setCheckIns(validCheckIns);
        }

        if (values[5][1]) {
          AsyncStorage.removeItem(STORAGE.pushToken).catch(() => {});
        }
        if (values[6][1] === '1') hasPromptedPushRef.current = true;

        const savedChat = safeParseJson<unknown>(values[7][1], null);
        if (Array.isArray(savedChat)) {
          const validSaved = stripLegacyGreetings(savedChat.filter(isValidChatMessage));
          if (validSaved.length > 0) {
            setChat(validSaved);
          }
        } else if (values[8][1]) {
          const oldChats = safeParseJson<unknown>(values[8][1], null);
          const first =
            oldChats && typeof oldChats === 'object'
              ? Object.values(oldChats as Record<string, unknown>).find(Array.isArray)
              : null;
          if (Array.isArray(first)) {
            const validOld = stripLegacyGreetings(first.filter(isValidChatMessage));
            if (validOld.length > 0) {
              setChat(validOld);
            }
          }
        }
      } catch {
        // Storage unavailable — fall back to defaults.
      } finally {
        setHydrated(true);
      }

      const currentPush = await getCurrentPushStatus();
      setPushStatus(currentPush);
    })();
  }, []);

  const [clockTick, setClockTick] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setClockTick(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  const realDate = useMemo(() => new Date(clockTick), [clockTick]);
  const snapshotDate = useMemo(
    () => (previewHour != null ? dateAtManilaHour(previewHour, realDate) : realDate),
    [previewHour, realDate],
  );
  const areas = useMemo(() => simulateAreas(snapshotDate, checkIns), [snapshotDate, checkIns]);
  const pulse = useMemo(() => simulatePulse(areas, snapshotDate), [areas, snapshotDate]);
  const lastUpdated = useMemo(() => formatManilaTime(realDate), [realDate]);
  const isOpen = useMemo(() => isMallOpen(snapshotDate), [snapshotDate]);
  const currentHourIdx = useMemo(() => currentHourIndex(snapshotDate), [snapshotDate]);
  const realHourIdx = useMemo(() => currentHourIndex(realDate), [realDate]);
  const trendHours = useMemo(() => trendHoursFor(snapshotDate), [snapshotDate]);

  const routePlan = useMemo(
    () => buildVisitPlan(plannedIds, areas, planStartHour, timeframe, optimizePlan),
    [plannedIds, areas, planStartHour, timeframe, optimizePlan],
  );

  const selectedArea = useMemo(
    () => areas.find((a) => a.id === selectedAreaId) ?? areas[0],
    [areas, selectedAreaId],
  );

  const syncedRef = useRef<{
    theme?: ThemeMode;
    selectedAreaId?: string;
    alerts?: string[];
    plannedIds?: string[];
    checkIns?: CrowdCheckIn[];
    chat?: ChatMessage[];
  } | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    const prev = syncedRef.current;
    if (!prev) {
      syncedRef.current = { theme, selectedAreaId, alerts, plannedIds, checkIns, chat };
      return;
    }
    const dirty: [string, string][] = [];
    if (prev.theme !== theme) dirty.push([STORAGE.theme, theme]);
    if (prev.selectedAreaId !== selectedAreaId) dirty.push([STORAGE.area, selectedAreaId]);
    if (prev.alerts !== alerts) dirty.push([STORAGE.alerts, JSON.stringify(alerts)]);
    if (prev.plannedIds !== plannedIds) dirty.push([STORAGE.plan, JSON.stringify(plannedIds)]);
    if (prev.checkIns !== checkIns) dirty.push([STORAGE.checkins, JSON.stringify(checkIns.slice(0, 20))]);
    if (prev.chat !== chat) dirty.push([STORAGE.chat, JSON.stringify(chat.slice(-30))]);
    syncedRef.current = { theme, selectedAreaId, alerts, plannedIds, checkIns, chat };
    if (dirty.length > 0) {
      AsyncStorage.multiSet(dirty).catch(() => {});
    }
  }, [hydrated, theme, selectedAreaId, alerts, plannedIds, checkIns, chat]);

  // Silently keep pre-trip push reminder synced on installed phones when push permission is granted
  useEffect(() => {
    if (Platform.OS === 'web' || !hydrated || pushStatus !== 'granted' || previewHour !== null) {
      return;
    }
    const firstStop = routePlan.stops[0];
    const reminderKey = firstStop
      ? `${routePlan.stops.length}|${firstStop.area.id}|${firstStop.area.name}|${routePlan.totalWaitMins}|${planStartHour}`
      : 'empty';
    if (lastReminderKeyRef.current === reminderKey) return;
    lastReminderKeyRef.current = reminderKey;

    if (!firstStop) {
      cancelVisitReminderAsync().catch(() => {});
      return;
    }
    scheduleVisitReminderAsync({
      stopCount: routePlan.stops.length,
      firstStopName: firstStop.area.name,
      firstStopId: firstStop.area.id,
      totalWaitMins: routePlan.totalWaitMins,
      startHour: planStartHour,
    }).catch(() => {});
  }, [hydrated, pushStatus, previewHour, routePlan, planStartHour]);

  const promptPushOnFirstInstall = useCallback(async () => {
    if (Platform.OS === 'web' || hasPromptedPushRef.current) return;
    hasPromptedPushRef.current = true;
    await AsyncStorage.setItem(STORAGE.pushPrompted, '1').catch(() => {});
    const res = await registerForMobilePushAsync();
    setPushStatus(res.status);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === 'light' ? 'dark' : 'light'));
  }, []);

  const selectArea = useCallback((id: string) => {
    if (AREAS.some((a) => a.id === id)) setSelectedAreaId(id);
  }, []);

  const toggleAlert = useCallback(
    (id: string) => {
      setAlerts((current) => {
        const exists = current.includes(id);
        const area = areas.find((a) => a.id === id);
        if (exists) {
          cancelAreaWatchNotificationAsync(id).catch(() => {});
          return current.filter((x) => x !== id);
        }
        if (area && pushStatus === 'granted') {
          scheduleAreaWatchNotificationAsync({
            areaId: area.id,
            areaName: area.name,
            bestWindow: area.nextQuietWindow ?? area.quietWindow,
          }).catch(() => {});
        }
        return [...current, id];
      });
    },
    [areas, pushStatus],
  );

  const togglePlanStop = useCallback((id: string) => {
    setPlannedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 5) return [...prev.slice(0, 4), id];
      return [...prev, id];
    });
  }, []);

  const setPlannedStops = useCallback((ids: string[]) => {
    setPlannedIds(ids.slice(0, 5));
  }, []);

  const clearPlan = useCallback(() => setPlannedIds([]), []);

  const submitCheckIn = useCallback(
    (areaId: string, feeling: 'quiet' | 'mod' | 'busy', zoneId?: string): boolean => {
      const area = areas.find((a) => a.id === areaId);
      if (!area || !VALID_FEELINGS.has(feeling)) return false;
      const nowMs = Date.now();
      const inCooldown = checkIns.some(
        (c) =>
          c.areaId === areaId &&
          c.timestamp <= nowMs &&
          nowMs - c.timestamp < CHECKIN_COOLDOWN_MS,
      );
      if (inCooldown) return false;
      const entry: CrowdCheckIn = {
        id: `ci-${nowMs}`,
        areaId,
        areaName: area.name,
        zoneId,
        feeling,
        time: formatManilaTime(),
        timestamp: nowMs,
      };
      setCheckIns((prev) => [entry, ...prev].slice(0, 20));
      return true;
    },
    [areas, checkIns],
  );

  const requestReply = useCallback(
    (question: string, history: AiTurn[]) => {
      const epoch = ++chatEpochRef.current;
      setAiError(null);
      setTyping(true);
      const dayLabel = timeframe === 'weekend' ? 'Weekend' : 'Today';
      const snapshotLabel =
        previewHour != null
          ? `Preview mode: ${formatHourNumber(previewHour)} (${dayLabel})`
          : `Live Manila clock: ${lastUpdated} (${dayLabel})`;

      askCrowdAiWithMeta(question, history, areas, {
        plannedIds,
        checkIns,
        snapshotLabel,
      }).then((reply) => {
        if (chatEpochRef.current !== epoch) return;
        if (reply.ok && reply.text) {
          setChat((current) => [
            ...current,
            {
              id: `a-${Date.now()}`,
              sender: 'assistant',
              text: reply.text,
              time: formatManilaTime(),
            },
          ]);
        } else {
          setAiError(reply.error ?? 'Live AI could not complete your request.');
        }
        setTyping(false);
      });
    },
    [areas, plannedIds, checkIns, previewHour, timeframe, lastUpdated],
  );

  const sendChat = useCallback(
    (text: string) => {
      const value = text.trim().slice(0, MAX_CHAT_INPUT_CHARS);
      if (!value || typing) return;

      const history: AiTurn[] = chat.slice(-10).map((message) => ({
        sender: message.sender,
        text: message.text,
      }));
      setChat((current) => [
        ...current,
        { id: `u-${Date.now()}`, sender: 'user', text: value, time: formatManilaTime() },
      ]);
      requestReply(value, history);
    },
    [chat, typing, requestReply],
  );

  const retryLastChat = useCallback(() => {
    if (typing) return;
    const lastUserIdx = [...chat].reverse().findIndex((m) => m.sender === 'user');
    if (lastUserIdx === -1) return;
    const actualIdx = chat.length - 1 - lastUserIdx;
    const question = chat[actualIdx].text;
    const history: AiTurn[] = chat.slice(Math.max(0, actualIdx - 10), actualIdx).map((m) => ({
      sender: m.sender,
      text: m.text,
    }));
    requestReply(question, history);
  }, [chat, typing, requestReply]);

  const clearChat = useCallback(() => {
    chatEpochRef.current += 1;
    setTyping(false);
    setAiError(null);
    setChat([]);
  }, []);

  const restoreChat = useCallback((previous: ChatMessage[]) => {
    chatEpochRef.current += 1;
    setTyping(false);
    setAiError(null);
    if (previous.length > 0) setChat(previous);
  }, []);

  const dismissAiError = useCallback(() => setAiError(null), []);

  const colors = theme === 'dark' ? darkColors : lightColors;

  const value = useMemo<AppContextValue>(
    () => ({
      hydrated,
      theme,
      colors,
      toggleTheme,
      selectedAreaId,
      selectedArea,
      selectArea,
      categoryFilter,
      setCategoryFilter,
      timeframe,
      setTimeframe,
      alerts,
      toggleAlert,
      areas,
      pulse,
      lastUpdated,
      isOpen,
      currentHourIdx,
      realHourIdx,
      trendHours,
      previewHour,
      setPreviewHour,
      plannedIds,
      togglePlanStop,
      setPlannedStops,
      clearPlan,
      planStartHour,
      setPlanStartHour,
      optimizePlan,
      setOptimizePlan,
      routePlan,
      checkIns,
      submitCheckIn,
      pushStatus,
      expoPushToken,
      promptPushOnFirstInstall,
      aiConfigured,
      aiError,
      dismissAiError,
      chat,
      typing,
      sendChat,
      retryLastChat,
      clearChat,
      restoreChat,
    }),
    [
      hydrated,
      theme,
      colors,
      toggleTheme,
      selectedAreaId,
      selectedArea,
      selectArea,
      categoryFilter,
      timeframe,
      alerts,
      toggleAlert,
      areas,
      pulse,
      lastUpdated,
      isOpen,
      currentHourIdx,
      realHourIdx,
      trendHours,
      previewHour,
      plannedIds,
      togglePlanStop,
      setPlannedStops,
      clearPlan,
      planStartHour,
      optimizePlan,
      routePlan,
      checkIns,
      submitCheckIn,
      pushStatus,
      expoPushToken,
      promptPushOnFirstInstall,
      aiConfigured,
      aiError,
      dismissAiError,
      chat,
      typing,
      sendChat,
      retryLastChat,
      clearChat,
      restoreChat,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
