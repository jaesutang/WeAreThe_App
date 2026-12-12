import { distanceKm, formatPace, paceFor, ZERO_PACE, type LatLngPoint } from './geo';

/**
 * Pure GPS run tracker (no React, no device APIs) so the filtering rules can
 * be tested in isolation. Rules are carried over from the web app's solo run:
 *
 * - Readings less accurate than MAX_ACCURACY_M are dropped.
 * - Distance is added at most every MIN_SEGMENT_SEC, and only when the
 *   segment speed is between MIN_SPEED_MPS and MAX_SPEED_MPS (GPS jumps).
 * - Below AUTO_PAUSE_SPEED_MPS for AUTO_PAUSE_AFTER_MS the clock stops
 *   (auto-pause) until the runner moves again.
 *
 * Unlike the web app, elapsed time is derived from timestamps rather than a
 * 1-second interval, so it stays correct while the app is in the background.
 */

export const MAX_ACCURACY_M = 40;
export const MIN_SEGMENT_SEC = 3;
export const MIN_SPEED_MPS = 0.3;
export const MAX_SPEED_MPS = 8;
export const AUTO_PAUSE_SPEED_MPS = 0.5;
export const AUTO_PAUSE_AFTER_MS = 2000;
export const CURRENT_PACE_WINDOW_MS = 20_000;

export interface LocationSample extends LatLngPoint {
  /** Epoch milliseconds when the reading was taken. */
  timestamp: number;
  /** Horizontal accuracy radius in metres; null if unknown. */
  accuracy: number | null;
  /** Device-reported speed in m/s; null or negative if unknown. */
  speed: number | null;
}

export type RunStatus = 'idle' | 'running' | 'paused' | 'finished';

export interface RunSnapshot {
  status: RunStatus;
  startedAt: number | null;
  elapsedSec: number;
  distanceKm: number;
  /** Accepted route points (what is drawn on the map and saved). */
  route: LatLngPoint[];
  /** Most recent reading that passed the accuracy filter. */
  position: LatLngPoint | null;
  currentPace: string;
  avgPace: string;
  autoPaused: boolean;
}

interface TimedPoint extends LatLngPoint {
  timestamp: number;
}

export class RunTracker {
  private status: RunStatus = 'idle';
  private startedAt: number | null = null;
  private endedAt: number | null = null;
  /** Milliseconds excluded from the clock (manual + auto pauses that ended). */
  private pausedMs = 0;
  /** Start of the pause in progress, manual or auto. */
  private pauseStartedAt: number | null = null;
  private manualPause = false;
  private lowSpeedSince: number | null = null;
  private autoPaused = false;

  private distance = 0;
  private route: LatLngPoint[] = [];
  private lastAccepted: TimedPoint | null = null;
  private position: LatLngPoint | null = null;
  private recent: TimedPoint[] = [];

  start(now: number) {
    if (this.status !== 'idle') return;
    this.status = 'running';
    this.startedAt = now;
  }

  pause(now: number) {
    if (this.status !== 'running') return;
    this.status = 'paused';
    this.manualPause = true;
    // An auto-pause in progress just becomes the manual pause.
    this.pauseStartedAt ??= now;
    this.autoPaused = false;
    this.lowSpeedSince = null;
  }

  resume(now: number) {
    if (this.status !== 'paused') return;
    this.status = 'running';
    this.manualPause = false;
    this.endPause(now);
    // Do not bridge the gap: the next fix starts a new segment.
    this.lastAccepted = null;
    this.recent = [];
  }

  finish(now: number) {
    if (this.status !== 'running' && this.status !== 'paused') return;
    this.endPause(now);
    this.status = 'finished';
    this.endedAt = now;
  }

  addSample(sample: LocationSample) {
    if (this.status !== 'running' && this.status !== 'paused') return;
    if (sample.accuracy != null && sample.accuracy > MAX_ACCURACY_M) return;

    const point: TimedPoint = { lat: sample.lat, lng: sample.lng, timestamp: sample.timestamp };
    this.position = { lat: sample.lat, lng: sample.lng };
    if (this.status === 'paused') return;

    this.recent.push(point);
    this.recent = this.recent.filter((p) => point.timestamp - p.timestamp <= CURRENT_PACE_WINDOW_MS);

    const speed = this.speedOf(sample);
    if (speed < AUTO_PAUSE_SPEED_MPS) {
      this.lowSpeedSince ??= sample.timestamp;
      if (!this.autoPaused && sample.timestamp - this.lowSpeedSince >= AUTO_PAUSE_AFTER_MS) {
        this.autoPaused = true;
        this.pauseStartedAt = this.lowSpeedSince + AUTO_PAUSE_AFTER_MS;
      }
      if (this.autoPaused) {
        // Standing still: keep the anchor fresh so drift is not counted.
        this.lastAccepted = point;
        return;
      }
    } else {
      this.lowSpeedSince = null;
      if (this.autoPaused) {
        this.autoPaused = false;
        this.endPause(sample.timestamp);
      }
    }

    if (!this.lastAccepted) {
      this.lastAccepted = point;
      this.route.push({ lat: point.lat, lng: point.lng });
      return;
    }

    const seconds = (point.timestamp - this.lastAccepted.timestamp) / 1000;
    if (seconds < MIN_SEGMENT_SEC) return;

    const km = distanceKm(this.lastAccepted, point);
    const mps = (km * 1000) / seconds;
    if (mps > MAX_SPEED_MPS) {
      // GPS jump: ignore this fix and keep measuring from the last good one.
      return;
    }
    if (mps >= MIN_SPEED_MPS) {
      this.distance += km;
      this.route.push({ lat: point.lat, lng: point.lng });
    }
    this.lastAccepted = point;
  }

  snapshot(now: number): RunSnapshot {
    const elapsedSec = this.elapsedSec(now);
    return {
      status: this.status,
      startedAt: this.startedAt,
      elapsedSec,
      distanceKm: this.distance,
      route: this.route.slice(),
      position: this.position,
      currentPace: this.currentPace(),
      avgPace: paceFor(this.distance, elapsedSec),
      autoPaused: this.autoPaused,
    };
  }

  private elapsedSec(now: number): number {
    if (this.startedAt == null) return 0;
    const end = this.endedAt ?? now;
    const openPause = this.pauseStartedAt != null ? Math.max(0, end - this.pauseStartedAt) : 0;
    return Math.max(0, Math.floor((end - this.startedAt - this.pausedMs - openPause) / 1000));
  }

  private endPause(now: number) {
    if (this.pauseStartedAt != null) {
      this.pausedMs += Math.max(0, now - this.pauseStartedAt);
      this.pauseStartedAt = null;
    }
    this.lowSpeedSince = null;
    this.autoPaused = false;
  }

  private speedOf(sample: LocationSample): number {
    if (sample.speed != null && sample.speed >= 0) return sample.speed;
    const prev = this.recent.length >= 2 ? this.recent[this.recent.length - 2] : null;
    if (!prev) return 0;
    const seconds = (sample.timestamp - prev.timestamp) / 1000;
    return seconds > 0 ? (distanceKm(prev, sample) * 1000) / seconds : 0;
  }

  private currentPace(): string {
    if (this.status !== 'running' || this.autoPaused || this.recent.length < 2) return ZERO_PACE;
    const first = this.recent[0];
    const last = this.recent[this.recent.length - 1];
    const seconds = (last.timestamp - first.timestamp) / 1000;
    let km = 0;
    for (let i = 1; i < this.recent.length; i++) km += distanceKm(this.recent[i - 1], this.recent[i]);
    if (seconds <= 0 || km <= 0) return ZERO_PACE;
    const mps = (km * 1000) / seconds;
    if (mps < AUTO_PAUSE_SPEED_MPS) return ZERO_PACE;
    return formatPace(1000 / mps / 60);
  }
}
