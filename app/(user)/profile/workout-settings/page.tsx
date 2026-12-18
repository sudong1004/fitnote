import { Dumbbell } from "lucide-react";

import { ScreenHeader } from "@/components/layout/screen-header";
import { requireUser } from "@/app/lib/dal";

import { RestTimerSettingsForm } from "./rest-timer-settings-form";

export const metadata = { title: "운동 설정 | FitNote" };

/**
 * 운동 설정. 지금은 휴식 타이머 하나다.
 * 값은 이 기기에만 저장한다(lib/rest-timer-settings.ts).
 */
export default async function WorkoutSettingsPage() {
  await requireUser();

  return (
    <main className="mx-auto w-full max-w-md pb-6">
      <ScreenHeader icon={Dumbbell} backHref="/profile" backLabel="내 정보로" title="운동 설정" />
      <div className="flex flex-col gap-3 px-4 pt-3.5">
        <RestTimerSettingsForm />
      </div>
    </main>
  );
}
