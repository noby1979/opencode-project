import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#F8FAFC] dark:bg-[#0B0E14] text-slate-900 dark:text-slate-100">
      <div className="max-w-md w-full bg-white dark:bg-[#121721] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="space-y-1">
          <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
            404 · Page Not Found
          </p>
          <h1 className="text-lg font-semibold">
            This route does not exist in Calibra
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Return to the scientific calculator and unit converter workbench.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center justify-center px-4 py-2 text-xs font-medium rounded-lg bg-amber-600 hover:bg-amber-700 text-white transition-colors"
        >
          Back to Workbench
        </Link>
      </div>
    </div>
  );
}
