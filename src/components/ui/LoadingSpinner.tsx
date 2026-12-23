export function LoadingSpinner({ label, className = "" }: { label?: string; className?: string }) {
  return (
    <span aria-label={label} className={`inline-flex items-center gap-2 ${className}`} role="status">
      <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-current/25 border-t-current motion-reduce:animate-none" />
      {label && <span>{label}</span>}
    </span>
  );
}
