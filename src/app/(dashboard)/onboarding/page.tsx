import { redirect } from "next/navigation";
import { getActiveTenantContext } from "@/lib/tenant";
import { OnboardingForm } from "@/components/onboarding/OnboardingForm";

export default async function OnboardingPage() {
  const context = await getActiveTenantContext();

  if (!context) {
    redirect("/login");
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6">
        <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
          Organisatie instellen
        </span>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          Maak uw bedrijfsprofiel aan
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Uw organisatie krijgt een eigen afgeschermde werkruimte en een
          publieke boekingslink voor klanten.
        </p>
      </div>

      <OnboardingForm defaultEmail={context.userEmail ?? ""} />
    </div>
  );
}
