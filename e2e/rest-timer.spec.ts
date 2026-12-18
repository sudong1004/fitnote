import { expect, test, type Page } from "@playwright/test";

import { newPage, signup, uniqueEmail } from "./helpers";

async function startWorkoutWithExercise(page: Page) {
  await page.goto("/home");
  await page.getByRole("button", { name: /운동 시작하기/ }).click();
  await page.waitForURL(/\/workouts\/[0-9a-f-]{36}$/);
  await page.getByRole("button", { name: "운동 추가" }).first().click();
  await page.getByLabel("운동 검색").fill("백스쿼트");
  await page.getByRole("button", { name: /^백스쿼트/ }).first().click();
  await page.getByRole("button", { name: "1개 추가" }).click();
  await expect(page.getByRole("button", { name: "세트 추가" })).toBeVisible();
}

test.describe("휴식 타이머", () => {
  test("설정에서 켜면 세트를 끝낼 때 바가 뜨고, 눌러서 크게 보고, 건너뛴다", async ({ browser }) => {
    const { context, page } = await newPage(browser);
    await signup(page, "MEMBER", "타이머회원", uniqueEmail("rest"));

    // 처음에는 꺼져 있다. 세트를 적어도 아무것도 뜨지 않는다.
    await startWorkoutWithExercise(page);
    const workoutUrl = page.url();
    await page.getByRole("button", { name: "세트 추가" }).click();
    await expect(page.getByLabel("1세트 중량(kg)")).toBeVisible();
    await expect(page.getByRole("button", { name: "휴식 타이머 크게 보기" })).toHaveCount(0);

    // 설정에서 켠다. 켜면 기본 시간과 소리 선택이 나온다.
    await page.goto("/profile");
    await page.getByRole("link", { name: /운동 설정/ }).click();
    await expect(page).toHaveURL(/\/profile\/workout-settings$/);
    const toggle = page.getByRole("switch", { name: "휴식 타이머" });
    await expect(toggle).toHaveAttribute("aria-checked", "false");
    await expect(page.getByRole("radiogroup", { name: "기본 휴식 시간" })).toHaveCount(0);
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", "true");
    await page.getByRole("radio", { name: "1분", exact: true }).click();
    await expect(page.getByRole("radio", { name: "1분", exact: true })).toHaveAttribute("aria-checked", "true");

    // 새로 열어도 설정이 남아 있다.
    await page.reload();
    await expect(page.getByRole("switch", { name: "휴식 타이머" })).toHaveAttribute("aria-checked", "true");

    // 세트를 끝내면 바가 뜬다.
    await page.goto(workoutUrl);
    await page.getByRole("button", { name: "세트 추가" }).click();
    const dock = page.getByRole("button", { name: "휴식 타이머 크게 보기" });
    await expect(dock).toBeVisible();
    await expect(dock.getByRole("timer")).toHaveText(/^00:0\d$/);

    // 눌러서 크게 본다. 목표는 설정한 1분, +15초를 누르면 1분 15초.
    await dock.click();
    const sheet = page.getByRole("dialog");
    await expect(sheet.getByText("목표 1분")).toBeVisible();
    await expect(sheet.getByText("다음")).toBeVisible();
    await sheet.getByRole("button", { name: "+15초" }).click();
    await expect(sheet.getByText("목표 1분 15초")).toBeVisible();
    await sheet.getByRole("button", { name: "−15초" }).click();
    await expect(sheet.getByText("목표 1분", { exact: true })).toBeVisible();

    // 건너뛰면 사라진다.
    await sheet.getByRole("button", { name: "건너뛰기" }).click();
    await expect(page.getByRole("button", { name: "휴식 타이머 크게 보기" })).toHaveCount(0);

    // 완료 체크로도 시작한다.
    await page.getByRole("button", { name: "1세트 완료 취소" }).click();
    await page.getByRole("button", { name: "1세트 완료", exact: true }).click();
    await expect(page.getByRole("button", { name: "휴식 타이머 크게 보기" })).toBeVisible();

    // 설정에서 끄면 다시 뜨지 않는다.
    await page.goto("/profile/workout-settings");
    await page.getByRole("switch", { name: "휴식 타이머" }).click();
    await page.goto(workoutUrl);
    await page.getByRole("button", { name: "세트 추가" }).click();
    await expect(page.getByLabel("2세트 중량(kg)")).toBeVisible();
    await expect(page.getByRole("button", { name: "휴식 타이머 크게 보기" })).toHaveCount(0);

    await context.close();
  });
});
