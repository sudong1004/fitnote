import { describe, expect, it } from "vitest";

import {
  DEFAULT_REST_TIMER_SETTINGS,
  clampTargetSec,
  formatClock,
  formatDuration,
  litSegments,
  parseRestTimerSettings,
  restProgress,
} from "@/lib/rest-timer";

describe("휴식 타이머 설정", () => {
  it("저장된 값이 없거나 깨졌으면 꺼진 기본값이다", () => {
    expect(parseRestTimerSettings(null)).toEqual(DEFAULT_REST_TIMER_SETTINGS);
    expect(parseRestTimerSettings("not json")).toEqual(DEFAULT_REST_TIMER_SETTINGS);
    expect(parseRestTimerSettings("123")).toEqual(DEFAULT_REST_TIMER_SETTINGS);
    expect(DEFAULT_REST_TIMER_SETTINGS.enabled).toBe(false);
  });

  it("저장된 값을 읽는다", () => {
    expect(
      parseRestTimerSettings(JSON.stringify({ enabled: true, targetSec: 120, sound: false })),
    ).toEqual({ enabled: true, targetSec: 120, sound: false });
  });

  it("목표 시간은 15초~10분 안으로 맞춘다", () => {
    expect(clampTargetSec(5)).toBe(15);
    expect(clampTargetSec(9999)).toBe(600);
    expect(clampTargetSec(Number.NaN)).toBe(90);
    expect(
      parseRestTimerSettings(JSON.stringify({ enabled: true, targetSec: 1 })).targetSec,
    ).toBe(15);
  });

  it("소리는 명시적으로 끈 경우에만 꺼진다", () => {
    expect(parseRestTimerSettings(JSON.stringify({ enabled: true })).sound).toBe(true);
  });
});

describe("휴식 타이머 표시", () => {
  it("분:초로 적는다", () => {
    expect(formatClock(0)).toBe("00:00");
    expect(formatClock(72)).toBe("01:12");
    expect(formatClock(3599)).toBe("59:59");
    expect(formatClock(-3)).toBe("00:00");
  });

  it("목표 시간을 말로 적는다", () => {
    expect(formatDuration(30)).toBe("30초");
    expect(formatDuration(60)).toBe("1분");
    expect(formatDuration(90)).toBe("1분 30초");
  });

  it("진행률은 0~1 로 자른다", () => {
    expect(restProgress(0, 90)).toBe(0);
    expect(restProgress(72, 90)).toBeCloseTo(0.8);
    expect(restProgress(200, 90)).toBe(1);
    expect(restProgress(10, 0)).toBe(1);
  });

  it("구간 게이지는 목표를 채우면 전부 켜진다", () => {
    expect(litSegments(0, 36)).toBe(0);
    expect(litSegments(0.8, 36)).toBe(28);
    expect(litSegments(1, 36)).toBe(36);
  });
});
