/** Two cards, yours and a friend's. The heart sits where they overlap. */
export default function Logo({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="9" y="12" width="29" height="41" rx="8" fill="#1DB870" transform="rotate(-10 23.5 32.5)" />
      <rect x="26" y="12" width="29" height="41" rx="8" fill="#FF6B57" transform="rotate(10 40.5 32.5)" />
      <path
        d="M32 43.5c-6.6-4.6-10.3-8.300-10.300-13 0-3.500 2.700-6 5.800-6 2 0 3.600 1 4.500 2.600.9-1.600 2.500-2.600 4.500-2.600 3.100 0 5.800 2.500 5.800 6 0 4.700-3.700 8.400-10.300 13z"
        fill="#fff"
      />
    </svg>
  );
}
