"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import {
  REST_STEP_SEC,
  clampTargetSec,
  formatClock,
  formatDuration,
  litSegments,
  restProgress,
} from "@/lib/rest-timer";
import { useRestTimerSettings } from "@/lib/rest-timer-settings";

/**
 * 휴식 타이머. 개인 운동을 적는 화면에서만 쓴다.
 *
 * 세트를 완료하거나 추가하면 시작하고, 평소에는 화면 아래에 작은 바로 떠 있다.
 * 바를 누르면 구간 게이지 시트가 열린다. 켜고 끄는 것은 설정(내 정보 > 운동 설정)에서만 한다.
 *
 * 시간은 "시작한 시각" 에서 계산한다. 1초마다 숫자를 하나씩 올리는 방식은 화면을 끄거나
 * 다른 앱에 다녀오면 멈춰 있다가 틀어지기 때문에, 돌아오면 그 순간의 정확한 시간이 보이게 한다.
 */

export type RestInfo = {
  /** "2세트 끝" */
  label: string;
  /** "3세트 · 60kg × 10회". 다음 세트를 모르면 null. */
  next: string | null;
};

type Run = RestInfo & { startedAt: number; targetSec: number };

const RestTimerContext = createContext<{ start: (info: RestInfo) => void }>({
  start: () => {},
});

/** 타이머가 없는 화면(트레이너, 지난 기록)에서는 아무 일도 하지 않는 함수가 돌아온다. */
export function useRestTimer() {
  return useContext(RestTimerContext);
}

type AudioWindow = typeof window & { webkitAudioContext?: typeof AudioContext };

export function RestTimerProvider({ children }: { children: ReactNode }) {
  const settings = useRestTimerSettings();
  const [run, setRun] = useState<Run | null>(null);
  const [now, setNow] = useState(0);
  const [open, setOpen] = useState(false);

  const settingsRef = useRef(settings);
  const runRef = useRef<Run | null>(null);
  const notifiedRef = useRef(false);
  const audioRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  /**
   * 소리는 사용자가 누른 순간에 열어 두어야 나중에 울릴 수 있다(아이폰 사파리).
   * 세트를 완료하는 탭이 바로 그 순간이라 start 안에서 준비한다.
   */
  const prepareAudio = useCallback(() => {
    if (!settingsRef.current.sound) return;
    try {
      const AudioCtor = window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
      if (!AudioCtor) return;
      audioRef.current ??= new AudioCtor();
      void audioRef.current.resume();
    } catch {
      // 소리를 못 쓰는 환경. 화면 표시만으로 충분하다.
    }
  }, []);

  const start = useCallback(
    (info: RestInfo) => {
      const current = settingsRef.current;
      if (!current.enabled) return;
      prepareAudio();
      const startedAt = Date.now();
      const next: Run = { ...info, startedAt, targetSec: current.targetSec };
      runRef.current = next;
      notifiedRef.current = false;
      setRun(next);
      setNow(startedAt);
    },
    [prepareAudio],
  );

  const skip = useCallback(() => {
    runRef.current = null;
    setRun(null);
    setOpen(false);
  }, []);

  const adjustTarget = useCallback((delta: number) => {
    const current = runRef.current;
    if (!current) return;
    const targetSec = clampTargetSec(current.targetSec + delta);
    const next = { ...current, targetSec };
    runRef.current = next;
    // 목표를 늘려서 아직 못 채운 상태가 되면 다시 알려 준다.
    if (Date.now() - current.startedAt < targetSec * 1000) notifiedRef.current = false;
    setRun(next);
  }, []);

  const active = run !== null;
  useEffect(() => {
    if (!active) return;

    function tick() {
      const time = Date.now();
      setNow(time);
      const current = runRef.current;
      if (current && !notifiedRef.current && time - current.startedAt >= current.targetSec * 1000) {
        notifiedRef.current = true;
        alertRestOver(settingsRef.current.sound, audioRef.current);
      }
    }

    const timer = window.setInterval(tick, 250);
    // 화면을 다시 켜거나 앱으로 돌아오면 곧바로 맞는 시간을 보여 준다.
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [active]);

  const value = useMemo(() => ({ start }), [start]);
  const visible = settings.enabled && run !== null;

  return (
    <RestTimerContext.Provider value={value}>
      {children}
      {visible ? (
        <>
          {/* 떠 있는 바가 마지막 줄을 가리지 않게 자리를 만든다. */}
          <div aria-hidden className="h-20" />
          <RestTimerDock
            run={run}
            now={now}
            onOpen={() => setOpen(true)}
            onSkip={skip}
            onAdjust={adjustTarget}
          />
          <Drawer open={open} onOpenChange={setOpen}>
            <DrawerContent className="mx-auto max-w-md rounded-t-[1.75rem]">
              <RestTimerSheet run={run} now={now} onSkip={skip} onAdjust={adjustTarget} />
            </DrawerContent>
          </Drawer>
        </>
      ) : null}
    </RestTimerContext.Provider>
  );
}

function elapsedOf(run: Run, now: number) {
  return Math.max(0, Math.floor((now - run.startedAt) / 1000));
}

function alertRestOver(sound: boolean, audio: AudioContext | null) {
  try {
    navigator.vibrate?.([200, 100, 200]);
  } catch {
    // 진동을 못 쓰는 기기.
  }
  if (!sound || !audio) return;
  try {
    // 짧은 두 번의 '띵'. 파일을 따로 받지 않아도 된다.
    [0, 0.22].forEach((offset) => {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const startAt = audio.currentTime + offset;
      oscillator.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.25, startAt + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.18);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(startAt);
      oscillator.stop(startAt + 0.2);
    });
  } catch {
    // 소리를 못 내는 환경.
  }
}

function RestTimerDock({
  run,
  now,
  onOpen,
  onSkip,
  onAdjust,
}: {
  run: Run;
  now: number;
  onOpen: () => void;
  onSkip: () => void;
  onAdjust: (delta: number) => void;
}) {
  const elapsed = elapsedOf(run, now);
  const done = elapsed >= run.targetSec;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-40 px-4"
      // 아래 탭 위에 뜬다. (탭 높이 4rem + 아래 여백 0.75rem + 간격)
      style={{ bottom: "calc(5.25rem + env(safe-area-inset-bottom))" }}
    >
      <div className="pointer-events-auto relative mx-auto flex h-17 max-w-sm items-center gap-2 overflow-hidden rounded-[1.25rem] border border-[#e3e8e5] bg-card pr-3 pl-5 shadow-[0_12px_36px_-4px_rgba(38,65,53,0.3),0_2px_8px_rgba(38,65,53,0.14)]">
        <span
          aria-hidden
          className="absolute top-1.5 left-1/2 h-1 w-8 -translate-x-1/2 rounded-full bg-[#d7dcd9]"
        />

        <button
          type="button"
          onClick={onOpen}
          aria-label="휴식 타이머 크게 보기"
          className="min-w-0 flex-1 pt-1.5 text-left"
        >
          <span className="block text-xs text-muted-foreground">
            {done ? "휴식 끝" : "휴식"}
          </span>
          <span
            role="timer"
            aria-live="off"
            className="block text-[1.625rem] leading-tight font-bold tabular-nums"
          >
            {formatClock(elapsed)}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onAdjust(REST_STEP_SEC)}
          className="h-11 shrink-0 rounded-xl border border-[#dfe4e1] bg-card px-3.5 text-[0.9375rem] font-semibold whitespace-nowrap"
        >
          +{REST_STEP_SEC}초
        </button>
        <button
          type="button"
          onClick={onSkip}
          className="h-11 shrink-0 rounded-xl bg-primary px-3.5 text-[0.9375rem] font-bold whitespace-nowrap text-white"
        >
          건너뛰기
        </button>

        <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.75 bg-line">
          <span
            className="block h-full bg-primary transition-[width] duration-300"
            style={{ width: `${restProgress(elapsed, run.targetSec) * 100}%` }}
          />
        </span>
      </div>
    </div>
  );
}

const SEGMENTS = 36;
const GAUGE_LIT_FROM = [168, 230, 207] as const; // brand-mid
const GAUGE_LIT_TO = [47, 107, 83] as const; // primary

function SegmentGauge({ progress }: { progress: number }) {
  const lit = litSegments(progress, SEGMENTS);
  const cx = 140;
  const cy = 138;
  const radius = 112;

  return (
    <svg viewBox="0 0 280 150" className="h-auto w-full max-w-70" aria-hidden>
      {Array.from({ length: SEGMENTS }, (_, index) => {
        const angle = Math.PI * (1 - index / (SEGMENTS - 1));
        const inner = radius - 10;
        const outer = radius + 10;
        const ratio = lit > 1 ? Math.min(index, lit - 1) / (lit - 1) : 0;
        const color = GAUGE_LIT_FROM.map((from, channel) =>
          Math.round(from + (GAUGE_LIT_TO[channel] - from) * ratio),
        ).join(",");
        return (
          <line
            key={index}
            x1={cx + inner * Math.cos(angle)}
            y1={cy - inner * Math.sin(angle)}
            x2={cx + outer * Math.cos(angle)}
            y2={cy - outer * Math.sin(angle)}
            stroke={index < lit ? `rgb(${color})` : "#e4e8e6"}
            strokeWidth={5}
            strokeLinecap="round"
          />
        );
      })}
    </svg>
  );
}

function RestTimerSheet({
  run,
  now,
  onSkip,
  onAdjust,
}: {
  run: Run;
  now: number;
  onSkip: () => void;
  onAdjust: (delta: number) => void;
}) {
  const elapsed = elapsedOf(run, now);
  const done = elapsed >= run.targetSec;

  return (
    <div className="flex flex-col items-center px-5 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
      <span aria-hidden className="mb-4 h-1.25 w-10 rounded-full bg-[#d7dcd9]" />
      <DrawerTitle className="sr-only">휴식 타이머</DrawerTitle>

      <div className="relative w-full max-w-70">
        <SegmentGauge progress={restProgress(elapsed, run.targetSec)} />
        <div className="absolute inset-x-0 top-[38%] flex flex-col items-center">
          <span className="text-xs text-muted-foreground">
            {done ? "휴식 끝" : `${run.label} · 휴식`}
          </span>
          <span
            role="timer"
            aria-live="off"
            className="text-[2.875rem] leading-tight font-bold tracking-tight tabular-nums"
          >
            {formatClock(elapsed)}
          </span>
          <span className="text-xs text-muted-foreground tabular-nums">
            목표 {formatDuration(run.targetSec)}
          </span>
        </div>
      </div>

      {run.next ? (
        <div className="mt-3.5 flex w-full items-center justify-between border-y border-line py-3 text-[0.9375rem]">
          <span className="text-muted-foreground">다음</span>
          <b className="font-semibold">{run.next}</b>
        </div>
      ) : null}

      <div className="mt-4 flex w-full gap-2">
        <button
          type="button"
          onClick={() => onAdjust(-REST_STEP_SEC)}
          className="h-11 flex-1 rounded-xl border border-[#dfe4e1] bg-card text-[0.9375rem] font-semibold"
        >
          −{REST_STEP_SEC}초
        </button>
        <button
          type="button"
          onClick={() => onAdjust(REST_STEP_SEC)}
          className="h-11 flex-1 rounded-xl border border-[#dfe4e1] bg-card text-[0.9375rem] font-semibold"
        >
          +{REST_STEP_SEC}초
        </button>
        <button
          type="button"
          onClick={onSkip}
          className="h-11 flex-[1.3] rounded-xl bg-primary text-[0.9375rem] font-bold text-white"
        >
          건너뛰기
        </button>
      </div>
    </div>
  );
}
