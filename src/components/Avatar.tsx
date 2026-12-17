import type { Candidate } from "@/lib/types";

/**
 * 프로필 그림. AI가 만든 그림이 있으면 그것을, 없으면(예시 모드)
 * 머리색·피부색만 담은 단순한 실루엣을 보여 준다.
 */
export function Portrait({
  c,
  size = 56,
  rounded = "rounded-full",
  className = "",
}: {
  c: Pick<Candidate, "hair" | "skin" | "bg" | "name" | "image">;
  size?: number | "fill";
  rounded?: string;
  className?: string;
}) {
  const style = size === "fill" ? undefined : { width: size, height: size };
  if (c.image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={c.image}
        alt={`${c.name} 프로필 사진`}
        className={`shrink-0 object-cover ${rounded} ${size === "fill" ? "h-full w-full" : ""} ${className}`}
        style={style}
      />
    );
  }
  return (
    <div
      className={`relative shrink-0 overflow-hidden ${rounded} ${size === "fill" ? "h-full w-full" : ""} ${className}`}
      style={{ ...style, background: `linear-gradient(160deg, ${c.bg[0]}, ${c.bg[1]})` }}
      role="img"
      aria-label={`${c.name} 프로필 이미지 자리`}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMax slice">
        {/* 뒷머리 */}
        <path d="M24 52 C22 26, 78 26, 76 52 L80 86 L20 86 Z" fill={c.hair} />
        {/* 어깨(성인 체형) */}
        <path d="M14 100 C16 80, 34 74, 50 74 C66 74, 84 80, 86 100 Z" fill="#ffffff" opacity="0.92" />
        <path d="M42 66 L58 66 L57 78 L43 78 Z" fill={c.skin} />
        {/* 얼굴 */}
        <ellipse cx="50" cy="50" rx="17" ry="19.5" fill={c.skin} />
        {/* 앞머리 */}
        <path d="M31 48 C30 30, 70 28, 69 48 C63 40, 55 37, 50 41 C45 37, 37 40, 31 48 Z" fill={c.hair} />
        {/* 눈·입 (웃는 얼굴) */}
        <path d="M40.5 52.5 q2.5 -2.6 5 0 M54.5 52.5 q2.5 -2.6 5 0" stroke="#3a2a30" strokeWidth="1.4" strokeLinecap="round" fill="none" />
        <path d="M47 60.5 q3 2.2 6 0" stroke="#c4566f" strokeWidth="1.3" strokeLinecap="round" fill="none" />
        {/* 볼 터치 */}
        <ellipse cx="41" cy="57" rx="3.2" ry="1.8" fill="#ff8fab" opacity="0.35" />
        <ellipse cx="59" cy="57" rx="3.2" ry="1.8" fill="#ff8fab" opacity="0.35" />
      </svg>
    </div>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff8fab" />
          <stop offset="1" stopColor="#ff5c8a" />
        </linearGradient>
      </defs>
      <path
        d="M32 56 C14 44, 6 34, 6 22 C6 13, 13 7, 21 7 C26 7, 30 10, 32 14 C34 10, 38 7, 43 7 C51 7, 58 13, 58 22 C58 34, 50 44, 32 56 Z"
        fill="url(#lg)"
      />
      <path d="M22 30 q4 -5 8 0 M34 30 q4 -5 8 0" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />
    </svg>
  );
}
