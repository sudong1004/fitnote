"use client";

import { useSyncExternalStore } from "react";

import {
  DEFAULT_REST_TIMER_SETTINGS,
  REST_TIMER_STORAGE_KEY,
  parseRestTimerSettings,
  type RestTimerSettings,
} from "@/lib/rest-timer";

/**
 * 휴식 타이머 설정을 이 기기의 localStorage 에서 읽고 쓴다.
 *
 * 설정 화면과 운동 기록 화면이 같은 값을 보도록 useSyncExternalStore 로 묶었다.
 * 서버에서 처음 그릴 때는 기본값(꺼짐)이고, 브라우저가 붙으면 저장된 값으로 바뀐다.
 * 사생활 보호 모드처럼 localStorage 를 못 쓰면 이번 방문 동안만 메모리에 둔다.
 */

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cached: RestTimerSettings = DEFAULT_REST_TIMER_SETTINGS;
let memoryRaw: string | null = null;

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(REST_TIMER_STORAGE_KEY);
  } catch {
    return memoryRaw;
  }
}

function getSnapshot(): RestTimerSettings {
  const raw = readRaw();
  // 같은 글자면 같은 객체를 돌려줘야 React 가 불필요하게 다시 그리지 않는다.
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parseRestTimerSettings(raw);
  }
  return cached;
}

function getServerSnapshot(): RestTimerSettings {
  return DEFAULT_REST_TIMER_SETTINGS;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // 다른 탭에서 바꾼 값도 따라온다.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useRestTimerSettings(): RestTimerSettings {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function saveRestTimerSettings(patch: Partial<RestTimerSettings>) {
  const next = parseRestTimerSettings(JSON.stringify({ ...getSnapshot(), ...patch }));
  const raw = JSON.stringify(next);
  memoryRaw = raw;
  try {
    window.localStorage.setItem(REST_TIMER_STORAGE_KEY, raw);
  } catch {
    // 저장이 막힌 브라우저. memoryRaw 로 이번 방문만 유지한다.
  }
  listeners.forEach((listener) => listener());
}
