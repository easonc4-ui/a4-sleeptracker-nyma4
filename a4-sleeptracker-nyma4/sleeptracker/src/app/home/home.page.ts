import { Component } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';

import {
  IonModal,
  IonButtons,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonItem,
  IonLabel,
  IonDatetime,
  IonList,
  IonSelect,
  IonSelectOption,
  IonSegment,
  IonSegmentButton,
  IonProgressBar,
} from '@ionic/angular/standalone';

import { SleepService } from '../services/sleep.service';
import { OvernightSleepData } from '../data/overnight-sleep-data';
import { StanfordSleepinessData } from '../data/stanford-sleepiness-data';
import { LocalNotifications } from '@capacitor/local-notifications';

type SleepTrendPoint = { label: string; hours: number };
type LastOvernight = { start: Date; end: Date; hours: number };
type LastSleepiness = { at: Date; level: number; desc: string };

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: true,
  imports: [
    IonButtons,
    IonModal,
    NgIf, NgFor,
    IonHeader, IonToolbar, IonTitle, IonContent,
    IonButton, IonCard, IonCardHeader, IonCardTitle, IonCardContent,
    IonItem, IonLabel, IonDatetime, IonList,
    IonSelect, IonSelectOption,
    IonSegment, IonSegmentButton,
    IonProgressBar,
    IonModal
  ],
})
export class HomePage {
  tab: 'log' | 'history' = 'log';

  bedTimeISO: string = new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString();
  wakeTimeISO: string = new Date().toISOString();

  sleepinessLevel: number = 4;
  sleepinessTimeISO: string = new Date().toISOString();

  // Reminder（Daily时间可选 + Demo 10s）
  reminderEnabled: boolean = false;
  reminderMode: 'demo10s' | 'daily' = 'demo10s';
  dailyTimeISO: string = this.makeTodayAtISO(12, 0);

  // 缓存（避免 History 卡）
  historyOvernight: OvernightSleepData[] = [];
  historySleepiness: StanfordSleepinessData[] = [];

  overnight7Count = 0;
  sleepiness7Count = 0;
  avgSleepHours7 = 0;
  avgSleepiness7 = 0;
  lastOvernight: LastOvernight | null = null;
  lastSleepiness: LastSleepiness | null = null;
  sleepTrend7: SleepTrendPoint[] = [];

  // Edit Modal state
  editOpen = false;
  editKind: 'overnight' | 'sleepiness' | null = null;
  editOvernightRef: OvernightSleepData | null = null;
  editSleepinessRef: StanfordSleepinessData | null = null;

  editBedISO = new Date().toISOString();
  editWakeISO = new Date().toISOString();

  editSleepLevel = 4;
  editSleepAtISO = new Date().toISOString();

  constructor(public sleepService: SleepService) {}

  ngOnInit() {
    this.refreshHistoryAndInsights();
  }

  /* -------- handlers (avoid strict typing issues) -------- */
  onTabChange(ev: any) {
    const v = ev?.detail?.value;
    this.tab = v === 'history' ? 'history' : 'log';
    if (this.tab === 'history') this.refreshHistoryAndInsights();
  }

  onBedTimeChange(ev: any) { const v = ev?.detail?.value; if (typeof v === 'string') this.bedTimeISO = v; }
  onWakeTimeChange(ev: any) { const v = ev?.detail?.value; if (typeof v === 'string') this.wakeTimeISO = v; }
  onSleepinessTimeChange(ev: any) { const v = ev?.detail?.value; if (typeof v === 'string') this.sleepinessTimeISO = v; }
  onSleepinessLevelChange(ev: any) { const n = Number(ev?.detail?.value); if (!Number.isNaN(n)) this.sleepinessLevel = n; }

  onReminderModeChange(ev: any) {
    const v = ev?.detail?.value;
    if (v === 'demo10s' || v === 'daily') this.reminderMode = v;
  }
  onDailyTimeChange(ev: any) { const v = ev?.detail?.value; if (typeof v === 'string') this.dailyTimeISO = v; }

  onEditBedChange(ev: any) { const v = ev?.detail?.value; if (typeof v === 'string') this.editBedISO = v; }
  onEditWakeChange(ev: any) { const v = ev?.detail?.value; if (typeof v === 'string') this.editWakeISO = v; }
  onEditSleepAtChange(ev: any) { const v = ev?.detail?.value; if (typeof v === 'string') this.editSleepAtISO = v; }
  onEditSleepLevelChange(ev: any) { const n = Number(ev?.detail?.value); if (!Number.isNaN(n)) this.editSleepLevel = n; }

  /* -------- core save -------- */
  saveOvernight() {
    const start = new Date(this.bedTimeISO);
    const end = new Date(this.wakeTimeISO);
    if (!(start < end)) { alert('Wake-up time must be after bed time.'); return; }

    // enforce 1/day by bed-date
    this.removeOvernightSameDay(start);

    this.sleepService.logOvernightData(new OvernightSleepData(start, end));
    this.refreshHistoryAndInsights();
    this.tab = 'history';
  }

  saveSleepiness() {
    const level = Number(this.sleepinessLevel);
    const at = new Date(this.sleepinessTimeISO);
    if (Number.isNaN(level) || level < 1 || level > 7) { alert('Sleepiness level must be 1–7.'); return; }

    this.sleepService.logSleepinessData(new StanfordSleepinessData(level, at));
    this.refreshHistoryAndInsights();
    this.tab = 'history';
  }

  /* -------- Reminder -------- */
  async enableReminder() {
    await LocalNotifications.requestPermissions();
    await LocalNotifications.cancel({ notifications: [{ id: 2001 }, { id: 2002 }] });

    if (this.reminderMode === 'demo10s') {
      await LocalNotifications.schedule({
        notifications: [{
          id: 2001,
          title: 'Sleepiness reminder',
          body: 'Please log your 1–7 score.',
          schedule: { at: new Date(Date.now() + 10_000) },
        }],
      });
    } else {
      const { hour, minute } = this.extractHourMinute(this.dailyTimeISO);
      await LocalNotifications.schedule({
        notifications: [{
          id: 2002,
          title: 'Daily sleepiness reminder',
          body: 'Quick 1–7 check-in.',
          schedule: { on: { hour, minute } },
        }],
      });
    }
    this.reminderEnabled = true;
  }
  async disableReminder() {
    await LocalNotifications.cancel({ notifications: [{ id: 2001 }, { id: 2002 }] });
    this.reminderEnabled = false;
  }
  async toggleReminder() { if (this.reminderEnabled) await this.disableReminder(); else await this.enableReminder(); }

  /* -------- Edit/Delete from History -------- */
  deleteOvernight(o: OvernightSleepData) {
    if (!confirm('Delete this overnight log?')) return;
    this.sleepService.deleteOvernight(o);
    this.refreshHistoryAndInsights();
  }

  deleteSleepiness(s: StanfordSleepinessData) {
    if (!confirm('Delete this sleepiness log?')) return;
    this.sleepService.deleteSleepiness(s);
    this.refreshHistoryAndInsights();
  }

  openEditOvernight(o: OvernightSleepData) {
    this.editKind = 'overnight';
    this.editOvernightRef = o;
    this.editSleepinessRef = null;

    this.editBedISO = this.getOvernightStart(o).toISOString();
    this.editWakeISO = this.getOvernightEnd(o).toISOString();

    this.editOpen = true;
  }

  openEditSleepiness(s: StanfordSleepinessData) {
    this.editKind = 'sleepiness';
    this.editSleepinessRef = s;
    this.editOvernightRef = null;

    this.editSleepLevel = this.getSleepinessLevel(s);
    this.editSleepAtISO = this.getSleepinessAt(s).toISOString();

    this.editOpen = true;
  }

  closeEdit() {
    this.editOpen = false;
    this.editKind = null;
    this.editOvernightRef = null;
    this.editSleepinessRef = null;
  }

  saveEdit() {
    if (this.editKind === 'overnight' && this.editOvernightRef) {
      const start = new Date(this.editBedISO);
      const end = new Date(this.editWakeISO);
      if (!(start < end)) { alert('Wake-up time must be after bed time.'); return; }

      // update via service (enforces 1/day by bed-date)
      this.sleepService.updateOvernight(this.editOvernightRef, start, end);
      this.refreshHistoryAndInsights();
      this.closeEdit();
      return;
    }

    if (this.editKind === 'sleepiness' && this.editSleepinessRef) {
      const level = Number(this.editSleepLevel);
      const at = new Date(this.editSleepAtISO);
      if (Number.isNaN(level) || level < 1 || level > 7) { alert('Sleepiness level must be 1–7.'); return; }

      this.sleepService.updateSleepiness(this.editSleepinessRef, level, at);
      this.refreshHistoryAndInsights();
      this.closeEdit();
      return;
    }
  }

  /* -------- Insights + cached history -------- */
  refreshHistoryAndInsights() {
    const overnight = [...SleepService.AllOvernightData];
    overnight.sort((a, b) => this.getOvernightStart(b).getTime() - this.getOvernightStart(a).getTime());
    this.historyOvernight = overnight;

    const sleepy = [...SleepService.AllSleepinessData];
    sleepy.sort((a, b) => this.getSleepinessAt(b).getTime() - this.getSleepinessAt(a).getTime());
    this.historySleepiness = sleepy;

    const overnight7 = overnight.filter(o => this.withinLastDays(this.getOvernightStart(o), 7));
    const sleepiness7 = sleepy.filter(s => this.withinLastDays(this.getSleepinessAt(s), 7));
    this.overnight7Count = overnight7.length;
    this.sleepiness7Count = sleepiness7.length;

    this.avgSleepHours7 = overnight7.length === 0 ? 0 : overnight7.reduce((acc, o) => {
      const ms = this.getOvernightEnd(o).getTime() - this.getOvernightStart(o).getTime();
      return acc + ms / (1000 * 60 * 60);
    }, 0) / overnight7.length;

    this.avgSleepiness7 = sleepiness7.length === 0 ? 0 : sleepiness7.reduce((acc, s) => acc + this.getSleepinessLevel(s), 0) / sleepiness7.length;

    const o0 = overnight[0];
    this.lastOvernight = o0 ? (() => {
      const start = this.getOvernightStart(o0);
      const end = this.getOvernightEnd(o0);
      const hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
      return { start, end, hours };
    })() : null;

    const s0 = sleepy[0];
    this.lastSleepiness = s0 ? (() => {
      const level = this.getSleepinessLevel(s0);
      const at = this.getSleepinessAt(s0);
      return { at, level, desc: this.sssDesc(level) };
    })() : null;

    const last7 = overnight7.slice(0, 7).reverse();
    this.sleepTrend7 = last7.map(o => {
      const start = this.getOvernightStart(o);
      const end = this.getOvernightEnd(o);
      const hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
      return { label: start.toLocaleDateString(), hours };
    });
  }

  /* -------- display helpers -------- */
  fmt(d: Date) { return d.toLocaleString(); }

  overnightDurationHours(o: OvernightSleepData): string {
    const ms = this.getOvernightEnd(o).getTime() - this.getOvernightStart(o).getTime();
    return `${(ms / (1000 * 60 * 60)).toFixed(2)}h`;
  }

  trendBarValue(hours: number): number {
    const v = hours / 12;
    return Math.max(0, Math.min(1, v));
  }

  sssDesc(level: number): string {
    const map: Record<number, string> = {
      1: 'Feeling active, vital, alert',
      2: 'Functioning at high levels',
      3: 'Awake, but relaxed',
      4: 'A little foggy',
      5: 'Foggy; losing interest',
      6: 'Sleepy; prefer to lie down',
      7: 'Almost dreaming; hard to stay awake',
    };
    return map[level] ?? '';
  }

  private withinLastDays(d: Date, days: number): boolean {
    const now = new Date();
    const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    return d >= cutoff;
  }

  /* -------- field access (compatible) -------- */
  getOvernightStart(o: OvernightSleepData): Date {
    const x: any = o as any;
    return new Date(x.sleepStart ?? x.start ?? x.startDate);
  }
  getOvernightEnd(o: OvernightSleepData): Date {
    const x: any = o as any;
    return new Date(x.sleepEnd ?? x.end ?? x.endDate);
  }
  getSleepinessAt(s: StanfordSleepinessData): Date {
    const x: any = s as any;
    return new Date(x.loggedAt ?? x.date ?? x.time);
  }
  getSleepinessLevel(s: StanfordSleepinessData): number {
    const x: any = s as any;
    return Number(x.level ?? x.sleepiness ?? x.loggedValue ?? x.value);
  }

  /* -------- enforce 1/day for log page only -------- */
  private dayKey(d: Date): string {
    const t = new Date(d);
    t.setHours(0, 0, 0, 0);
    return t.toISOString().slice(0, 10);
  }
  private removeOvernightSameDay(start: Date) {
    const key = this.dayKey(start);

    for (let i = SleepService.AllOvernightData.length - 1; i >= 0; i--) {
      const s = this.getOvernightStart(SleepService.AllOvernightData[i]);
      if (this.dayKey(s) === key) {
        this.sleepService.deleteOvernight(SleepService.AllOvernightData[i]);
      }
    }
  }

  /* -------- daily time helpers -------- */
  private makeTodayAtISO(hour: number, minute: number): string {
    const d = new Date();
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
  }
  private extractHourMinute(iso: string): { hour: number; minute: number } {
    const d = new Date(iso);
    return { hour: d.getHours(), minute: d.getMinutes() };
  }

  /* trackBy (smooth lists) */
  trackByOvernight = (_: number, o: OvernightSleepData) => this.getOvernightStart(o).getTime() + this.getOvernightEnd(o).getTime();
  trackBySleepiness = (_: number, s: StanfordSleepinessData) => this.getSleepinessAt(s).getTime() * 10 + this.getSleepinessLevel(s);
  trackByTrend = (_: number, t: SleepTrendPoint) => t.label;
}