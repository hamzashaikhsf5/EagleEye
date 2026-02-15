import { Link } from "wouter";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[var(--eagle-green-light)]">
      <div className="text-center p-12">
        <div className="w-20 h-20 bg-[var(--eagle-green)]/10 rounded-3xl flex items-center justify-center mx-auto mb-6 text-[var(--eagle-green)]">
          <span className="text-4xl font-black">404</span>
        </div>
        <h1 className="text-2xl font-black text-[var(--eagle-text)] mb-2">Page Not Found</h1>
        <p className="text-[var(--eagle-text-muted)] font-medium mb-8">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <Link href="/dashboard">
          <button className="px-8 py-3.5 rounded-xl font-bold text-sm bg-[var(--eagle-green)] text-white hover:bg-[var(--eagle-green-hover)] shadow-sm transition-all active:scale-[0.98]">
            Back to Dashboard
          </button>
        </Link>
      </div>
    </div>
  );
}
