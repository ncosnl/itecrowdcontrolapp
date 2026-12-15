import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import {
  AndroidImportance,
  cancelScheduledNotificationAsync,
  getAllScheduledNotificationsAsync,
  getExpoPushTokenAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';

export const CROWD_CHANNEL_ID = 'crowd-alerts';
export const PLANNER_CHANNEL_ID = 'visit-planner';

export type PushStatus = 'idle' | 'granted' | 'denied' | 'web' | 'unavailable';

export interface PushRegistrationResult {
  status: PushStatus;
  token: string | null;
  message: string;
}

// Configure foreground presentation behavior on native iOS/Android
if (Platform.OS !== 'web') {
  setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function ensureAndroidChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  await setNotificationChannelAsync(CROWD_CHANNEL_ID, {
    name: 'Crowd Drop Alerts',
    description: 'Alerts when watched SM City Batangas areas quiet down.',
    importance: AndroidImportance.HIGH,
    vibrationPattern: [0, 200, 140, 200],
    lightColor: '#005C55',
  });

  await setNotificationChannelAsync(PLANNER_CHANNEL_ID, {
    name: 'Visit Plan Reminders',
    description: 'Pre-departure reminders for your planned SM City Batangas route.',
    importance: AndroidImportance.MAX,
    vibrationPattern: [0, 250, 200, 250],
    lightColor: '#005C55',
  });
}

export async function getCurrentPushStatus(): Promise<PushStatus> {
  if (Platform.OS === 'web') return 'web';
  try {
    const { status } = await getPermissionsAsync();
    if (status === 'granted') return 'granted';
    if (status === 'denied') return 'denied';
    return 'idle';
  } catch {
    return 'unavailable';
  }
}

export async function registerForMobilePushAsync(): Promise<PushRegistrationResult> {
  if (Platform.OS === 'web') {
    return {
      status: 'web',
      token: null,
      message: 'Install on an iOS or Android phone to enable native push alerts.',
    };
  }

  try {
    await ensureAndroidChannels();

    const { status: existing } = await getPermissionsAsync();
    let finalStatus = existing;

    if (existing !== 'granted') {
      const { status } = await requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      return {
        status: 'denied',
        token: null,
        message: 'Notification permission denied. Enable alerts in your phone Settings.',
      };
    }

    if (!Device.isDevice) {
      return {
        status: 'granted',
        token: null,
        message: 'Local alerts enabled (remote push token requires a physical phone).',
      };
    }

    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;

    if (!projectId) {
      return {
        status: 'granted',
        token: null,
        message: 'Local alerts enabled (configure EAS projectId for remote push).',
      };
    }

    try {
      const tokenResponse = await getExpoPushTokenAsync({ projectId });
      return {
        status: 'granted',
        token: tokenResponse.data,
        message: 'Push notifications active on this phone.',
      };
    } catch {
      // Local notifications still work even if running in Expo Go / offline
      return {
        status: 'granted',
        token: null,
        message: 'Local alerts enabled. Use a dev/production build for remote Expo push.',
      };
    }
  } catch {
    return {
      status: 'unavailable',
      token: null,
      message: 'Push notifications are unavailable on this runtime.',
    };
  }
}

export async function cancelVisitReminderAsync(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const scheduled = await getAllScheduledNotificationsAsync();
    for (const item of scheduled) {
      if (item.content.data?.kind === 'visit-plan') {
        await cancelScheduledNotificationAsync(item.identifier);
      }
    }
  } catch {
    // Ignore cancellation errors
  }
}

/** Schedule a native pre-departure notification for the shopper's planned visit. */
export async function scheduleVisitReminderAsync(params: {
  stopCount: number;
  firstStopName: string;
  firstStopId: string;
  totalWaitMins: number;
  startHour: number;
}): Promise<{ ok: boolean; message: string }> {
  if (Platform.OS === 'web') {
    return {
      ok: false,
      message: 'Install on a phone to receive scheduled visit reminders.',
    };
  }

  try {
    await ensureAndroidChannels();

    // Cancel any older planner reminders before scheduling fresh one
    await cancelVisitReminderAsync();

    // Target 15 minutes before departure hour (next occurrence in local time)
    const now = new Date();
    const target = new Date(now);
    const remindHour = params.startHour > 10 ? params.startHour - 1 : 9;
    target.setHours(remindHour, 45, 0, 0);
    if (target.getTime() <= now.getTime() + 60_000) {
      target.setDate(target.getDate() + 1);
    }

    const hour12 = params.startHour % 12 || 12;
    const suffix = params.startHour >= 12 ? 'PM' : 'AM';

    await scheduleNotificationAsync({
      content: {
        title: `SM City Batangas trip at ${hour12} ${suffix}`,
        body: `${params.stopCount} stops starting at ${params.firstStopName} (~${params.totalWaitMins}m total wait). Tap to view your route.`,
        sound: true,
        data: {
          kind: 'visit-plan',
          route: '/(tabs)/planner',
          areaId: params.firstStopId,
        },
      },
      trigger: {
        type: SchedulableTriggerInputTypes.DATE,
        date: target,
        channelId: PLANNER_CHANNEL_ID,
      },
    });

    const remindH12 = remindHour % 12 || 12;
    const remindSfx = remindHour >= 12 ? 'PM' : 'AM';
    return {
      ok: true,
      message: `Reminder scheduled for ${remindH12}:45 ${remindSfx}.`,
    };
  } catch {
    return {
      ok: false,
      message: 'Could not schedule reminder. Check notification permissions.',
    };
  }
}

/** Schedule a crowd-drop reminder when the shopper watches a specific area on mobile. */
export async function scheduleAreaWatchNotificationAsync(params: {
  areaId: string;
  areaName: string;
  bestWindow: string;
}): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const { status } = await getPermissionsAsync();
    if (status !== 'granted') return false;
    await ensureAndroidChannels();

    // Avoid duplicate reminders for the same watched area
    const scheduled = await getAllScheduledNotificationsAsync();
    for (const item of scheduled) {
      if (item.content.data?.kind === 'area-watch' && item.content.data?.areaId === params.areaId) {
        await cancelScheduledNotificationAsync(item.identifier);
      }
    }

    await scheduleNotificationAsync({
      content: {
        title: `Watching ${params.areaName}`,
        body: `Best upcoming calm window: ${params.bestWindow}. Tap to inspect live waits.`,
        sound: true,
        data: {
          kind: 'area-watch',
          route: `/area/${params.areaId}`,
          areaId: params.areaId,
        },
      },
      trigger: {
        type: SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 60 * 30,
        repeats: false,
        channelId: CROWD_CHANNEL_ID,
      },
    });
    return true;
  } catch {
    return false;
  }
}

export async function cancelAreaWatchNotificationAsync(areaId: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const scheduled = await getAllScheduledNotificationsAsync();
    for (const item of scheduled) {
      if (item.content.data?.kind === 'area-watch' && item.content.data?.areaId === areaId) {
        await cancelScheduledNotificationAsync(item.identifier);
      }
    }
  } catch {
    // Ignore cancellation errors
  }
}

/** Fires an instant 3-second test notification on iOS/Android so users can verify phone alerts right away. */
export async function sendTestPushNotificationAsync(summaryText: string): Promise<{
  ok: boolean;
  message: string;
}> {
  if (Platform.OS === 'web') {
    return {
      ok: false,
      message: 'Install the mobile app on iOS or Android to test native push notifications.',
    };
  }

  try {
    await ensureAndroidChannels();
    await scheduleNotificationAsync({
      content: {
        title: 'Crowd Control • SM City Batangas',
        body: summaryText,
        sound: true,
        data: { kind: 'test', route: '/(tabs)/planner' },
      },
      trigger: {
        type: SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 3,
        repeats: false,
        channelId: CROWD_CHANNEL_ID,
      },
    });
    return { ok: true, message: 'Test push notification scheduled (arrives in 3s).' };
  } catch {
    return { ok: false, message: 'Could not schedule test alert. Enable notifications first.' };
  }
}
