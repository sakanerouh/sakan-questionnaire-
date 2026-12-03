import "server-only";
import { z } from "zod";
import { auditDatabase } from "./access";
import { AuditError } from "./http";

/** What the "Before we begin" page sends along with the email. All optional for older clients and legacy reports. */
export const beginDetailsInput = {
  firstName: z.string().trim().max(100).optional(),
  marketingOptIn: z.boolean().optional(),
  consent: z.boolean().optional(),
};

type BeginDetails = { firstName?: string; marketingOptIn?: boolean; consent?: boolean };

/**
 * New (prepaid) audits must arrive with a first name and the consent tick-box.
 * Saves them, with the updates choice, on the audit session before any payment starts.
 */
export async function saveBeginDetails(sessionId: string, details: BeginDetails) {
  if (!details.firstName || details.consent !== true) {
    throw new AuditError(400, "Enter your first name and tick the box to confirm you're choosing this for yourself.");
  }
  const { error } = await auditDatabase().from("anonymous_sessions").update({
    first_name: details.firstName,
    marketing_opt_in: details.marketingOptIn === true,
    consented_at: new Date().toISOString(),
  }).eq("id", sessionId);
  if (error) throw new AuditError(503, "Your details could not be saved. Please try again.");
}
