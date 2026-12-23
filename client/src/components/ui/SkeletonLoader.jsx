export default function SkeletonLoader({ className = "" }) {
  return (
    <div
      aria-label="Loading"
      className={`animate-pulse rounded-lg bg-slate-200 ${className}`}
      role="status"
    >
      <span className="sr-only">Loading...</span>
    </div>
  );
}
