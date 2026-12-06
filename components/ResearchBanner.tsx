export default function ResearchBanner() {
  return (
    <div className="card rounded-2xl border-l-4 !border-l-brand-600 p-5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-brand-600">
        Research notice
      </p>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">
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
