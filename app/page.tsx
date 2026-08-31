import RegistrationForm from "@/components/RegistrationForm";
import ResearchBanner from "@/components/ResearchBanner";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-4 py-16">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-slate-900">
          Registration Behavior Data Collection Portal
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Create an account to participate in this research study.
        </p>
      </div>

      <ResearchBanner />

      <RegistrationForm />

      <p className="text-center text-xs text-slate-400">
        Researcher access:{" "}
        <a href="/admin" className="underline hover:text-slate-600">
          Admin Panel
        </a>
      </p>
    </main>
  );
}
