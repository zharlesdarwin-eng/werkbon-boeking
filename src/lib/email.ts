import { buildIcsCalendar } from "@/lib/ics";
import { formatEur } from "@/lib/pricing";

export interface SendBookingConfirmationEmailParams {
  bookingId: string;
  referenceCode: string;
  organizationName: string;
  serviceName: string;
  durationMin: number;
  startAt: string;
  endAt: string;
  estimatedPriceEur: number;
  customerName: string;
  customerEmail: string;
  manageUrl: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDutchDateTime(iso: string): string {
  return new Intl.DateTimeFormat("nl-NL", {
    timeZone: "Europe/Amsterdam",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export async function sendBookingConfirmationEmail(
  params: SendBookingConfirmationEmailParams,
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.info(
      `[email] RESEND_API_KEY niet ingesteld; bevestigingsmail voor ${params.referenceCode} overgeslagen.`,
    );
    return;
  }

  const fromEmail =
    process.env.RESEND_FROM_EMAIL ?? "WerkBon & Boeking <onboarding@resend.dev>";

  const icsContent = buildIcsCalendar(params.organizationName, [
    {
      uid: params.bookingId,
      summary: `${params.serviceName} - ${params.organizationName}`,
      description: `Referentie: ${params.referenceCode}\nRichtprijs: ${formatEur(params.estimatedPriceEur)}\nBeheer of annuleer: ${params.manageUrl}`,
      startAt: params.startAt,
      endAt: params.endAt,
      status: "TENTATIVE",
    },
  ]);

  const safeCustomerName = escapeHtml(params.customerName);
  const safeOrgName = escapeHtml(params.organizationName);
  const safeServiceName = escapeHtml(params.serviceName);

  const html = `
    <div style="font-family: system-ui, sans-serif; color: #0f172a; max-width: 560px; margin: 0 auto;">
      <h2 style="margin-bottom: 8px;">Aanvraag ontvangen (${params.referenceCode})</h2>
      <p>Beste ${safeCustomerName},</p>
      <p>Bedankt voor uw aanvraag bij <strong>${safeOrgName}</strong>. Hieronder vindt u het overzicht:</p>
      <ul>
        <li><strong>Dienst:</strong> ${safeServiceName} (${params.durationMin} min)</li>
        <li><strong>Tijdslot:</strong> ${formatDutchDateTime(params.startAt)}</li>
        <li><strong>Geschatte richtprijs:</strong> ${formatEur(params.estimatedPriceEur)}</li>
      </ul>
      <p>Wilt u uw afspraak bekijken of tot 24 uur van tevoren annuleren? Gebruik onderstaande persoonlijke link:</p>
      <p><a href="${params.manageUrl}" style="display: inline-block; background: #0f172a; color: #ffffff; padding: 10px 16px; border-radius: 8px; text-decoration: none;">Afspraak beheren</a></p>
    </div>
  `;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [params.customerEmail],
        subject: `Aanvraagbevestiging ${params.referenceCode} - ${params.organizationName}`,
        html,
        attachments: [
          {
            filename: `afspraak-${params.referenceCode.toLowerCase()}.ics`,
            content: Buffer.from(icsContent, "utf8").toString("base64"),
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[email] Resend fout (${response.status}): ${errorText}`);
    }
  } catch (err) {
    console.error("[email] Kon bevestigingsmail niet versturen:", err);
  }
}
