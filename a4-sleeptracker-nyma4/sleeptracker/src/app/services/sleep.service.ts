import { Injectable } from '@angular/core';
import { SleepData } from '../data/sleep-data';
import { OvernightSleepData } from '../data/overnight-sleep-data';
import { StanfordSleepinessData } from '../data/stanford-sleepiness-data';

type StoredOvernight = { sleepStart: string; sleepEnd: string };
type StoredSleepiness = { level: number; loggedAt: string };
type StoredState = { overnight: StoredOvernight[]; sleepiness: StoredSleepiness[] };

@Injectable({ providedIn: 'root' })
export class SleepService {
  private static STORAGE_KEY = 'sleeptracker_state_v1';
  private static didInit = false;

  public static AllSleepData: SleepData[] = [];
  public static AllOvernightData: OvernightSleepData[] = [];
  public static AllSleepinessData: StanfordSleepinessData[] = [];

  constructor() {
    if (!SleepService.didInit) {
      this.loadFromStorageOrDefault();
      SleepService.didInit = true;
    }
  }

  /* ---------- Create (used by Log page) ---------- */
  public logOvernightData(sleepData: OvernightSleepData) {
    SleepService.AllOvernightData.push(sleepData);
    this.rebuildAllSleepData();
    this.saveToStorage();
  }

  public logSleepinessData(sleepData: StanfordSleepinessData) {
    SleepService.AllSleepinessData.push(sleepData);
    this.rebuildAllSleepData();
    this.saveToStorage();
  }

  /* ---------- Delete (used by History) ---------- */
  public deleteOvernight(target: OvernightSleepData) {
    this.removeByRef(SleepService.AllOvernightData, target);
    this.removeByRef(SleepService.AllSleepData, target);
    this.saveToStorage();
  }

  public deleteSleepiness(target: StanfordSleepinessData) {
    this.removeByRef(SleepService.AllSleepinessData, target);
    this.removeByRef(SleepService.AllSleepData, target);
    this.saveToStorage();
  }

  /* ---------- Update (used by History Edit) ---------- */
  // Update overnight and enforce 1/day by bed-date.
  public updateOvernight(target: OvernightSleepData, newStart: Date, newEnd: Date) {
    // remove the one being edited
    this.deleteOvernight(target);

    // remove any other overnight on same day (1 per day)
    const key = this.dayKey(newStart);
    for (let i = SleepService.AllOvernightData.length - 1; i >= 0; i--) {
      const o: any = SleepService.AllOvernightData[i] as any;
      const s = new Date(o.sleepStart ?? o.start ?? o.startDate);
      if (this.dayKey(s) === key) {
        const ref = SleepService.AllOvernightData[i];
        this.deleteOvernight(ref);
      }
    }

    // add updated one
    this.logOvernightData(new OvernightSleepData(newStart, newEnd));
  }

  public updateSleepiness(target: StanfordSleepinessData, newLevel: number, newAt: Date) {
    this.deleteSleepiness(target);
    this.logSleepinessData(new StanfordSleepinessData(newLevel, newAt));
  }

  public clearAll() {
    SleepService.AllOvernightData.length = 0;
    SleepService.AllSleepinessData.length = 0;
    SleepService.AllSleepData.length = 0;
    localStorage.removeItem(SleepService.STORAGE_KEY);
  }

  /* ---------- Storage ---------- */
  private loadFromStorageOrDefault() {
    const raw = localStorage.getItem(SleepService.STORAGE_KEY);
    if (raw) {
      try {
        const state = JSON.parse(raw) as StoredState;

        SleepService.AllOvernightData.length = 0;
        SleepService.AllSleepinessData.length = 0;

        for (const o of state.overnight ?? []) {
          SleepService.AllOvernightData.push(
            new OvernightSleepData(new Date(o.sleepStart), new Date(o.sleepEnd))
          );
        }
        for (const s of state.sleepiness ?? []) {
          SleepService.AllSleepinessData.push(
            new StanfordSleepinessData(s.level, new Date(s.loggedAt))
          );
        }

        this.rebuildAllSleepData();
        return;
      } catch (e) {
        console.warn('Failed to parse saved sleep data; fallback to defaults.', e);
      }
    }

    this.addDefaultData();
    this.saveToStorage();
  }

  private saveToStorage() {
    const state: StoredState = {
      overnight: SleepService.AllOvernightData.map((o: any) => ({
        sleepStart: new Date(o.sleepStart ?? o.start ?? o.startDate).toISOString(),
        sleepEnd: new Date(o.sleepEnd ?? o.end ?? o.endDate).toISOString(),
      })),
      sleepiness: SleepService.AllSleepinessData.map((s: any) => ({
        level: Number(s.level ?? s.sleepiness ?? s.value ?? s.loggedValue),
        loggedAt: new Date(s.loggedAt ?? s.date ?? s.time).toISOString(),
      })),
    };
    localStorage.setItem(SleepService.STORAGE_KEY, JSON.stringify(state));
  }

  private rebuildAllSleepData() {
    SleepService.AllSleepData.length = 0;
    for (const o of SleepService.AllOvernightData) SleepService.AllSleepData.push(o);
    for (const s of SleepService.AllSleepinessData) SleepService.AllSleepData.push(s);
  }

  private addDefaultData() {
    let goToBed = new Date();
    goToBed.setDate(goToBed.getDate() - 1);
    goToBed.setHours(1, 3, 0);

    let wakeUp = new Date();
    wakeUp.setTime(goToBed.getTime() + 8 * 60 * 60 * 1000);
    this.logOvernightData(new OvernightSleepData(goToBed, wakeUp));

    const sleepinessDate = new Date();
    sleepinessDate.setDate(sleepinessDate.getDate() - 1);
    sleepinessDate.setHours(14, 38, 0);
    this.logSleepinessData(new StanfordSleepinessData(4, sleepinessDate));

    goToBed = new Date();
    goToBed.setDate(goToBed.getDate() - 1);
    goToBed.setHours(23, 11, 0);

    wakeUp = new Date();
    wakeUp.setTime(goToBed.getTime() + 9 * 60 * 60 * 1000);
    this.logOvernightData(new OvernightSleepData(goToBed, wakeUp));
  }

  private removeByRef<T>(arr: T[], ref: T) {
    const idx = arr.indexOf(ref);
    if (idx >= 0) arr.splice(idx, 1);
  }

  private dayKey(d: Date): string {
    const t = new Date(d);
    t.setHours(0, 0, 0, 0);
    return t.toISOString().slice(0, 10);
  }
}