export default function Toast({ message }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={`pointer-events-none fixed bottom-6 left-1/2 z-50 max-w-[min(460px,calc(100vw-40px))] -translate-x-1/2 rounded-[10px] bg-[var(--toast-bg)] px-5 py-3 text-center text-sm font-semibold text-[#fbf7f4] shadow-[0_12px_32px_rgba(43,36,32,0.14)] transition-all duration-200 ${
        message ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
      }`}
    >
      {message}
    </div>
  );
}
