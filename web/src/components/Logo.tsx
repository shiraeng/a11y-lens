/** Five raised dots, like tactile paving and braille cells. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="var(--ink)" />
      <g fill="var(--signal)">
        <circle cx="10" cy="10" r="3" />
        <circle cx="22" cy="10" r="3" />
        <circle cx="16" cy="16" r="3" />
        <circle cx="10" cy="22" r="3" />
        <circle cx="22" cy="22" r="3" />
      </g>
    </svg>
  );
}
