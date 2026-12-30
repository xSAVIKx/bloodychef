interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = "brand-mark" }: BrandMarkProps) {
  return (
    <span class={className} aria-hidden="true">
      <svg viewBox="0 0 128 128" width="32" height="32" fill="currentColor" focusable="false">
        <path
          fill-rule="evenodd"
          d="M 36 77 L 36 66.83 A 16 16 0 0 1 45.56 36.40 A 19 19 0 0 1 82.44 36.40 A 16 16 0 0 1 92 66.83 L 92 77 Z M 64 38 C 64 38 54 50.5 54 58 A 10 10 0 0 0 74 58 C 74 50.5 64 38 64 38 Z"
        />
        <rect x="36" y="84" width="56" height="17" rx="5" />
      </svg>
    </span>
  );
}
