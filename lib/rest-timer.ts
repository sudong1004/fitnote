/**
 * 휴식 타이머의 순수한 계산. 화면·저장소와 떨어뜨려 두어서 테스트로 확인할 수 있다.
 *
 * 타이머는 개인 운동 기록 화면에서만 쓰고, 설정에서 켜고 끈다. 값은 이 기기의
 * localStorage 에만 둔다. 계정에 저장할 만큼 중요한 값이 아니고, 체육관에서 쓰는
 * 폰마다 다르게 두고 싶을 수 있어서다.
 */

export const REST_TIMER_STORAGE_KEY = "fitnote:rest-timer";

/** 설정에서 고르는 기본 휴식 시간(초). */
export const REST_PRESETS_SEC = [30, 60, 90, 120, 180] as const;

/** 타이머 화면의 ±버튼이 바꾸는 단위(초). */
export const REST_STEP_SEC = 15;
export const REST_MIN_SEC = 15;
export const REST_MAX_SEC = 600;

export type RestTimerSettings = {
  enabled: boolean;
  /** 목표 휴식 시간(초). */
  targetSec: number;
  sound: boolean;
};

/** 처음에는 꺼 둔다. 쓰려는 사람만 설정에서 켠다. */
export const DEFAULT_REST_TIMER_SETTINGS: RestTimerSettings = {
  enabled: false,
  targetSec: 90,
  sound: true,
};

export function clampTargetSec(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_REST_TIMER_SETTINGS.targetSec;
  return Math.min(REST_MAX_SEC, Math.max(REST_MIN_SEC, Math.round(value)));
}

/** 저장된 글자를 설정으로 되돌린다. 깨졌거나 낯선 값은 기본값으로 둔다. */
export function parseRestTimerSettings(raw: string | null): RestTimerSettings {
  if (!raw) return DEFAULT_REST_TIMER_SETTINGS;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null) return DEFAULT_REST_TIMER_SETTINGS;
    const record = value as Record<string, unknown>;
    return {
      enabled: record.enabled === true,
      targetSec:
        typeof record.targetSec === "number"
          ? clampTargetSec(record.targetSec)
          : DEFAULT_REST_TIMER_SETTINGS.targetSec,
      sound: record.sound !== false,
    };
  } catch {
    return DEFAULT_REST_TIMER_SETTINGS;
  }
}

/** 1분 12초 → "01:12". 99분을 넘기면 분이 늘어난다. */
export function formatClock(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/** 90 → "1분 30초", 60 → "1분", 30 → "30초". */
export function formatDuration(totalSec: number): string {
  const minutes = Math.floor(totalSec / 60);
  const seconds = totalSec % 60;
  if (minutes === 0) return `${seconds}초`;
  return seconds === 0 ? `${minutes}분` : `${minutes}분 ${seconds}초`;
}

/** 지난 시간 / 목표. 0 ~ 1 사이로 자른다. */
export function restProgress(elapsedSec: number, targetSec: number): number {
  if (targetSec <= 0) return 1;
  return Math.min(1, Math.max(0, elapsedSec / targetSec));
}

/** 구간 게이지에서 켜진 막대 수. 목표를 채우면 전부 켜진다. */
export function litSegments(progress: number, total: number): number {
  return Math.min(total, Math.floor(progress * total + 1e-9));
}
