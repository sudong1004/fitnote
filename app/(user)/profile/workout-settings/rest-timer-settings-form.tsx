"use client";

import { Timer } from "lucide-react";

import { REST_PRESETS_SEC, formatDuration } from "@/lib/rest-timer";
import { saveRestTimerSettings, useRestTimerSettings } from "@/lib/rest-timer-settings";
import { cn } from "@/lib/utils";

function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-7.5 w-12.5 shrink-0 rounded-full transition-colors",
        checked ? "bg-primary" : "bg-[#cfd5d2]",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 size-6.5 rounded-full bg-white shadow-sm transition-[left]",
          checked ? "left-5.5" : "left-0.5",
        )}
      />
    </button>
  );
}

export function RestTimerSettingsForm() {
  const settings = useRestTimerSettings();

  return (
    <>
      <section className="rounded-[1.25rem] border border-border px-4">
        <div className="flex min-h-18 items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-[0.875rem] bg-brand-muted text-primary">
            <Timer className="size-5" strokeWidth={1.9} aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <b className="block text-base">휴식 타이머</b>
            <span className="block text-[0.8125rem] leading-snug text-muted-foreground">
              개인 운동에서 세트를 끝내면 쉬는 시간을 재요
            </span>
          </span>
          <Switch
            checked={settings.enabled}
            onChange={(enabled) => saveRestTimerSettings({ enabled })}
            label="휴식 타이머"
          />
        </div>

        {settings.enabled ? (
          <>
            <div className="border-t border-line py-3.5">
              <b className="block text-sm">기본 휴식 시간</b>
              <div role="radiogroup" aria-label="기본 휴식 시간" className="mt-2.5 flex flex-wrap gap-2">
                {REST_PRESETS_SEC.map((sec) => {
                  const selected = settings.targetSec === sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => saveRestTimerSettings({ targetSec: sec })}
                      className={cn(
                        "h-11 min-w-15 rounded-[0.875rem] px-3.5 text-[0.9375rem] transition-colors",
                        selected
                          ? "bg-primary font-extrabold text-white"
                          : "bg-surface font-semibold text-ink",
                      )}
                    >
                      {formatDuration(sec)}
                    </button>
                  );
                })}
              </div>
              {REST_PRESETS_SEC.every((sec) => sec !== settings.targetSec) ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  지금은 {formatDuration(settings.targetSec)}로 되어 있어요.
                </p>
              ) : null}
            </div>

            <div className="flex min-h-16 items-center gap-3 border-t border-line">
              <span className="min-w-0 flex-1">
                <b className="block text-base">끝나면 소리 내기</b>
                <span className="block text-[0.8125rem] text-muted-foreground">
                  화면이 켜져 있을 때 울려요
                </span>
              </span>
              <Switch
                checked={settings.sound}
                onChange={(sound) => saveRestTimerSettings({ sound })}
                label="끝나면 소리 내기"
              />
            </div>
          </>
        ) : null}
      </section>

      <p className="rounded-[0.875rem] bg-wash px-3.5 py-3 text-[0.8125rem] leading-relaxed text-primary">
        수업 기록 화면에서는 타이머를 쓰지 않아요. 화면을 끄면 알림은 오지 않지만, 다시 켜면 지난 시간이
        정확하게 이어져요. 이 설정은 지금 쓰는 기기에만 저장돼요.
      </p>
    </>
  );
}
