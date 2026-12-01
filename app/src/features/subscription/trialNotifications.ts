// Local reminders of the end of the trial (only when notifications are allowed). Recomputed each
// time the subscription changes: a purchase (or any right other than the trial) cancels them.
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';

import i18n from '@/i18n';
import type { MySubscription } from '@/lib/queries';

import { isPermissionGranted } from '../reminders/reminders';
import { trialReminders, type TrialReminderKind } from './trial';

const PREFIX = 'trial-';
// Morning, after the daily reminder
const AT = { hour: 10, minute: 0 };
const URLS: Record<TrialReminderKind, string> = {
  d10: '/plans',
  d12: '/plans',
  d14: '/plans',
  // Trial over: the app opens on the subscription screen (limited access)
  d15: '/',
  d21: '/',
};

export async function syncTrialNotifications(subscription: MySubscription): Promise<void> {
  if (!(await isPermissionGranted())) return;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const n of scheduled) {
    if (n.identifier.startsWith(PREFIX)) {
      await Notifications.cancelScheduledNotificationAsync(n.identifier);
    }
  }
  for (const r of trialReminders(subscription, new Date(), AT)) {
    await Notifications.scheduleNotificationAsync({
      identifier: `${PREFIX}${r.kind}`,
      content: {
        title: i18n.t(`trial.notifications.${r.kind}.title`),
        body: i18n.t(`trial.notifications.${r.kind}.body`),
        data: { url: URLS[r.kind] },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.date },
    });
  }
}

export function useTrialNotifications(subscription: MySubscription | undefined) {
  const key = subscription
    ? `${subscription.status}|${subscription.trial_ends_at}|${subscription.beta_until}|${subscription.provider}`
    : '';
  useEffect(() => {
    if (!subscription) return;
    void syncTrialNotifications(subscription).catch(() => undefined);
    // Recomputed only when what decides the reminders changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
