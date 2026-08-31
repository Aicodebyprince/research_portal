export default function ResearchBanner() {
  return (
    <div className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-900">
      <p>
        This portal is being used for{" "}
        <span className="font-semibold">
          MSc Computer Science Research on Registration Security and User Behavior.
        </span>{" "}
        No fraud-detection decisions are made from your data — it is collected purely
        for academic analysis.
      </p>
    </div>
  );
}
