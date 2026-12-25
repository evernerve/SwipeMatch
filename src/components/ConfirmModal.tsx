import { CircleCheck, Info, TriangleAlert } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  type?: 'warning' | 'info' | 'success';
}

export default function ConfirmModal({
  isOpen,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  type = 'warning'
}: ConfirmModalProps) {
  if (!isOpen) return null;

  const Icon = { warning: TriangleAlert, info: Info, success: CircleCheck }[type];
  const color = {
    warning: 'bg-coral-50 text-coral-600',
    info: 'bg-gray-100 text-ink',
    success: 'bg-primary-50 text-primary-600'
  }[type];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-5 backdrop-blur-sm">
      <div className="animate-fadeIn w-full max-w-sm rounded-[32px] bg-white p-6 text-center shadow-lift">
        <span className={`mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full ${color}`}>
          <Icon size={26} strokeWidth={2.2} />
        </span>
        <h2 className="text-[22px] font-bold tracking-[-0.025em]">{title}</h2>
        <p className="mb-6 mt-2 text-[15px] leading-relaxed text-gray-600">{message}</p>
        <div className="flex gap-2.5">
          <button onClick={onCancel} className="btn-secondary flex-1 px-4">{cancelText}</button>
          <button onClick={onConfirm} className="btn-primary flex-1 px-4">{confirmText}</button>
        </div>
      </div>
    </div>
  );
}
