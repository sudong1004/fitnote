import Link from "next/link";

import { ChevronLeft, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * 회원 화면의 제목 줄. 연한 민트 면(wash) 안에 [뒤로] [아이콘 칩] 제목 + 한 줄 설명 + 오른쪽 자리.
 *
 * 민트 면은 제목 줄(과 그 밑 탭 줄)까지만 깐다. 본문은 흰 바탕 그대로라 목록·카드의 모양은
 * 예전과 같다. 모든 회원 화면이 이 한 모양을 써서 어디를 열어도 제목 줄이 같다.
 * (홈은 인사말 머리말이 따로 있어 MintBand 만 쓴다.)
 */
export function MintBand({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-b-[1.875rem] bg-wash pt-4 pb-4", className)}>{children}</div>
  );
}

export function ScreenHeader({
  icon: Icon,
  title,
  subtitle,
  right,
  backHref,
  backLabel = "뒤로",
  back,
  children,
}: {
  icon: LucideIcon;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  right?: React.ReactNode;
  /** 있으면 왼쪽에 동그란 뒤로 버튼을 둔다. 탭 화면(캘린더·알림장 등)은 비운다. */
  backHref?: string;
  backLabel?: string;
  /** 링크 대신 직접 만든 뒤로 버튼(예: 바로 전 화면으로 돌아가는 알림). */
  back?: React.ReactNode;
  /** 제목 줄 바로 밑에 같은 민트 면으로 묶을 것(탭 줄 등). */
  children?: React.ReactNode;
}) {
  return (
    <MintBand className={children ? "pb-0" : undefined}>
      <header className="flex items-center gap-2.5 px-4">
        {back ? (
          back
        ) : backHref ? (
          <Link
            href={backHref}
            aria-label={backLabel}
            className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-white text-ink"
          >
            <ChevronLeft className="size-4.5" aria-hidden />
          </Link>
        ) : null}
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[0.875rem] bg-primary text-white">
          <Icon className="size-5.5" strokeWidth={1.9} aria-hidden />
        </span>
        <span className="min-w-0 flex-1 leading-tight">
          <h1 className="truncate text-[1.3125rem] font-extrabold tracking-tight">{title}</h1>
          {subtitle ? (
            <span className="block truncate text-xs text-muted-foreground tabular-nums">
              {subtitle}
            </span>
          ) : null}
        </span>
        {right ? <span className="shrink-0">{right}</span> : null}
      </header>
      {children}
    </MintBand>
  );
}
