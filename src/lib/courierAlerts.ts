import { supabase, isSupabaseConfigured } from './supabase';
import { isSoundOn, playChosenSound } from './soundEngine';
import { loadUserPreferences } from './userPreferences';

export interface CourierAlert {
  id: string;
  accountTitle: string;
  accountNumber: string;
  mobileNumber: string;
  courierDate: string;
  ageDays: number;
  level: 'NEAR' | 'DUE' | 'OVERDUE';
  isUrgent: boolean;
}

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export async function fetchCourierAlerts(outletId?: string | null): Promise<CourierAlert[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  let query = supabase
    .from('courier_records')
    .select('id, courier_date, account_title, account_number, mobile_number, status, is_urgent')
    .eq('status', 'PENDING')
    .order('courier_date', { ascending: true });
  if (outletId) query = query.eq('outlet_id', outletId);
  const { data, error } = await query;
  if (error || !data) return [];
  const today = new Date(`${todayStr()}T00:00:00`).getTime();
  // Preferences → Notifications: warn after this many pending days
  // (default 6, as before: near at 6, due at 7, overdue after 7).
  const warningDays = loadUserPreferences().courierPendingWarningDays || 6;
  return data
    .map((r: any) => {
      const ageDays = Math.max(
        0,
        Math.floor((today - new Date(`${r.courier_date}T00:00:00`).getTime()) / 86400000)
      );
      return {
        id: r.id,
        accountTitle: r.account_title,
        accountNumber: r.account_number,
        mobileNumber: r.mobile_number,
        courierDate: r.courier_date,
        ageDays,
        level: (ageDays > warningDays + 1 ? 'OVERDUE' : ageDays === warningDays + 1 ? 'DUE' : 'NEAR') as CourierAlert['level'],
        isUrgent: !!r.is_urgent
      };
    })
    .filter((a) => a.ageDays >= warningDays)
    .sort((a, b) => Number(b.isUrgent) - Number(a.isUrgent) || b.ageDays - a.ageDays);
}

/** Soft two-note "tunn" chime, like a phone notification.
 *  Resolves true only when the sound actually started playing. */
export async function playNotificationSound(force = false): Promise<boolean> {
  if (!force && !isSoundOn('notification')) return false;
  if (!force && playChosenSound('notification')) return true;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return false;
    const ctx: AudioContext = new AudioCtx();
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => undefined);
    }
    if (ctx.state !== 'running') {
      void ctx.close().catch(() => undefined);
      return false;
    }
    const notes = [1318.5, 1760, 1318.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + 0.03 + i * 0.18;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.35, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.7);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.75);
    });
    window.setTimeout(() => void ctx.close().catch(() => undefined), 1800);
    return true;
  } catch {
    return false;
  }
}

export type CourierAlertState = 'read' | 'cleared';

// Overdue alerts are daily: reading/clearing hides today's alert only,
// and a fresh one appears the next day until the file is sent.
export const courierAlertKey = (alert: CourierAlert) =>
  alert.level === 'OVERDUE'
    ? `${alert.id}:OVERDUE:${todayStr()}`
    : `${alert.id}:${alert.level}`;

const storageKey = (userId: string) => `courier-alert-states-${userId}`;

export function loadCourierAlertStates(userId?: string | null): Record<string, CourierAlertState> {
  if (!userId) return {};
  try {
    return JSON.parse(localStorage.getItem(storageKey(userId)) || '{}');
  } catch {
    return {};
  }
}

export function saveCourierAlertState(
  userId: string | null | undefined,
  alert: CourierAlert,
  state: CourierAlertState
) {
  if (!userId) return;
  const states = loadCourierAlertStates(userId);
  states[courierAlertKey(alert)] = state;
  localStorage.setItem(storageKey(userId), JSON.stringify(states));
  window.dispatchEvent(new CustomEvent('courier-alerts-changed'));
}
