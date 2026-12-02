import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, darkColors, lightColors } from '@/theme/colors';
import {
  AREAS,
  Area,
  AreaCategory,
  formatManilaTime,
  simulateAreas,
  simulatePulse,
} from '@/data/areas';
import { AiTurn, askCrowdAi } from '@/services/ai';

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
  chat: ChatMessage[];
  typing: boolean;
  sendChat: (text: string) => void;
  clearChat: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const STORAGE = {
  theme: 'crowd-control-theme',
  area: 'crowd-control-area',
  alerts: 'crowd-control-alerts',
  chat: 'crowd-control-chat',
  oldChats: 'crowd-control-chats',
};

const GREETING: ChatMessage = {
  id: 'cc-greeting',
  sender: 'assistant',
  text: `Crowd Control is monitoring ${AREAS.length} areas at SM City Batangas. Ask me about the Food Court, parking, cinemas, shops, or the quietest area right now.`,
  time: formatManilaTime(),
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [selectedAreaId, setSelectedAreaId] = useState('food-court');
  const [categoryFilter, setCategoryFilter] = useState<AreaCategory | 'All'>('All');
  const [timeframe, setTimeframe] = useState<Timeframe>('today');
  const [alerts, setAlerts] = useState<string[]>([]);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [typing, setTyping] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const values = await AsyncStorage.multiGet([
          STORAGE.theme,
          STORAGE.area,
          STORAGE.alerts,
          STORAGE.chat,
          STORAGE.oldChats,
        ]);
        if (values[0][1] === 'dark' || values[0][1] === 'light') setTheme(values[0][1] as ThemeMode);
        const savedArea = values[1][1];
        if (savedArea && AREAS.some((a) => a.id === savedArea)) setSelectedAreaId(savedArea);
        if (values[2][1]) setAlerts(JSON.parse(values[2][1]));

        const savedChat = values[3][1] ? JSON.parse(values[3][1]) : null;
        if (Array.isArray(savedChat) && savedChat.length) {
          setChat(savedChat);
        } else if (values[4][1]) {
          const oldChats = JSON.parse(values[4][1]);
          const first = oldChats && Object.values(oldChats).find(Array.isArray);
          if (first && (first as ChatMessage[]).length) setChat(first as ChatMessage[]);
        }
      } catch {
        // Storage unavailable — fall back to defaults.
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  const [clockTick, setClockTick] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setClockTick(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  const areas = useMemo(() => simulateAreas(new Date(clockTick)), [clockTick]);
  const pulse = useMemo(() => simulatePulse(areas), [areas]);

  const selectedArea = useMemo(
    () => areas.find((a) => a.id === selectedAreaId) ?? areas[0],
    [areas, selectedAreaId],
  );

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.multiSet([
      [STORAGE.theme, theme],
      [STORAGE.area, selectedAreaId],
      [STORAGE.alerts, JSON.stringify(alerts)],
      [STORAGE.chat, JSON.stringify(chat.slice(-30))],
    ]).catch(() => {});
  }, [hydrated, theme, selectedAreaId, alerts, chat]);

  useEffect(() => {
    if (hydrated && chat.length === 0) setChat([GREETING]);
  }, [hydrated, chat.length]);

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === 'light' ? 'dark' : 'light'));
  }, []);

  const selectArea = useCallback((id: string) => {
    if (AREAS.some((a) => a.id === id)) setSelectedAreaId(id);
  }, []);

  const toggleAlert = useCallback((id: string) => {
    setAlerts((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    );
  }, []);

  const sendChat = useCallback(
    (text: string) => {
      const value = text.trim();
      if (!value || typing) return;

      const history: AiTurn[] = chat.slice(-10).map((message) => ({
        sender: message.sender,
        text: message.text,
      }));
      setChat((current) => [
        ...current,
        { id: `u-${Date.now()}`, sender: 'user', text: value, time: formatManilaTime() },
      ]);
      setTyping(true);

      askCrowdAi(value, history, areas).then((reply) => {
        setChat((current) => [
          ...current,
          {
            id: `a-${Date.now()}`,
            sender: 'assistant',
            text: reply,
            time: formatManilaTime(),
          },
        ]);
        setTyping(false);
      });
    },
    [chat, typing, areas],
  );

  const clearChat = useCallback(() => setChat([GREETING]), []);

  const colors = theme === 'dark' ? darkColors : lightColors;

  const value: AppContextValue = {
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
    chat,
    typing,
    sendChat,
    clearChat,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
