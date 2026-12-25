import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';

interface ToastProps {
  isOpen: boolean;
  message: string;
  type?: 'success' | 'error' | 'info';
  onClose: () => void;
}

export default function Toast({ isOpen, message, type = 'success', onClose }: ToastProps) {
  if (!isOpen) return null;

  const Icon = { success: CircleCheck, error: CircleAlert, info: Info }[type];
  const color = { success: 'text-primary-400', error: 'text-coral-500', info: 'text-gray-300' }[type];

  // Auto close after 3 seconds
  setTimeout(onClose, 3000);

  return (
    <div className="pointer-events-none fixed inset-x-4 z-50 flex justify-center" style={{ top: 'calc(var(--safe-top) + 64px)' }}>
      <div className="animate-slideDown pointer-events-auto flex max-w-md items-center gap-3 rounded-full bg-ink py-3 pl-4 pr-3 text-white shadow-lift">
        <Icon size={20} className={`shrink-0 ${color}`} />
        <p className="text-[15px] font-medium leading-snug">{message}</p>
        <button onClick={onClose} aria-label="Close" className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-white/60 hover:text-white">
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
