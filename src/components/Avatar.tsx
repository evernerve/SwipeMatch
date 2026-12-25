/** Green for you, coral for a friend. */
export default function Avatar({ name, friend = false, className = 'h-10 w-10' }: { name: string; friend?: boolean; className?: string }) {
  return (
    <span className={`avatar ${friend ? 'bg-coral-500' : 'bg-primary-500'} ${className}`} aria-hidden="true">
      {name.charAt(0).toUpperCase()}
    </span>
  );
}
