"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import Swal from "sweetalert2";
import { useLocale, useTranslations } from "next-intl";
import type { AppLocale } from "@/i18n/routing";
import { useQuestionnaireStore } from "@/lib/questionnaireStore";
import { sakanSwal } from "@/components/sakan/Brand";

type EmailForm = { email: string };

export function PaymentWall({ reportId }: { reportId: string }) {
  const [loading, setLoading] = useState(false);
  const locale = useLocale() as AppLocale;
  const t = useTranslations("payment");
  const emailSchema = z.object({ email: z.string().email(t("emailInvalid")) });
  const { sessionId, email, setEmail } = useQuestionnaireStore();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EmailForm>({
    defaultValues: { email },
  });

  const onSubmit = async (values: EmailForm) => {
    const parsed = emailSchema.safeParse(values);
    if (!parsed.success) return;

    setLoading(true);
    setEmail(parsed.data.email);

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          reportId,
          email: parsed.data.email,
          locale,
        }),
      });
      const data = (await response.json()) as { error?: string; url?: string; demo?: boolean };

      if (!response.ok || !data.url) {
        throw new Error(data.error || t("checkoutError"));
      }

      if (data.demo) {
        await Swal.fire({
          title: t("demoTitle"),
          text: t("demoText"),
          icon: "info",
          ...sakanSwal,
        });
      }

      window.location.assign(data.url);
    } catch (error) {
      Swal.fire({
        title: t("paymentErrorTitle"),
        text: error instanceof Error ? error.message : t("tryAgain"),
        icon: "warning",
        ...sakanSwal,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="sb-card sb-card--line flex flex-col gap-4 p-6">
      <h2 className="font-sb-serif text-[1.6rem] leading-[1.25] font-normal">{t("title")}</h2>
      <p className="sb-lead">{t("body")}</p>
      <label className="sb-field">
        {t("emailLabel")}
        <input
          {...register("email", { required: true })}
          type="email"
          placeholder={t("emailPlaceholder")}
          className="sb-input"
        />
      </label>
      {errors.email && <p className="text-sm text-sb-accent">{errors.email.message}</p>}
      <button type="submit" disabled={loading} className="sb-btn w-full">
        {loading ? t("openingCheckout") : t("unlock")}
      </button>
      <p className="text-xs leading-5 text-sb-ink-soft">{t("disclaimer")}</p>
    </form>
  );
}
