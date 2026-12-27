export default function ResearchBanner() {
  return (
    <div className="card rounded-3xl p-6 sm:p-7">
      <p className="eyebrow flex items-center gap-2">
        <span className="h-1.5 w-1.5 rounded-full bg-brand-600" aria-hidden="true" />
        Research notice
      </p>
      <p className="mt-3 text-sm leading-relaxed text-slate-600">
        This portal supports{" "}
        <span className="font-semibold text-slate-900">
          MSc Computer Science research on registration security and user behavior.
        </span>{" "}
        No fraud-detection decisions are made from your data — it is collected purely
        for academic analysis.
      </p>
    </div>
  );
}
