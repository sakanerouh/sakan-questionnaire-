"use client";

import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { AuditIntroVideo } from "@/components/AuditIntroVideo";
import { SakanStatus, SakanTop, sakanSwal } from "@/components/sakan/Brand";
import { ReportWritingScreen } from "@/components/sakan/ReportWritingScreen";
import { useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import {
  bundledQuestionnaireSnapshot,
  questionScreensFrom,
  type QuestionnaireSnapshot,
} from "@/lib/questionnaireSnapshot";
import { useQuestionnaireStore } from "@/lib/questionnaireStore";
import type { SakanResult } from "@/lib/schemas";
import { ProgressBar } from "./ProgressBar";
import { QuestionScreen } from "./QuestionScreen";
import { SectionIntro } from "./SectionIntro";
import { FeaturedReflectionScreen } from "./FeaturedReflectionScreen";
import { WelcomeScreen } from "./WelcomeScreen";

const isTypingTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false;

  return Boolean(
    target.closest("input, textarea, select, button, a, [contenteditable='true']"),
  );
};

export function QuestionnaireFlow() {
  const router = useRouter();
  const locale = useLocale() as AppLocale;
  const ui = useTranslations("questionnaireUi");
  const common = useTranslations("common");
  const [mounted, setMounted] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [snapshot, setSnapshot] = useState<QuestionnaireSnapshot | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const {
    sessionId,
    email,
    answers,
    currentIndex,
    setAnswer,
    setCurrentIndex,
    setQuestionnaireVersionId,
    setResult,
  } = useQuestionnaireStore();

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setMounted(true));

    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ sessionId, locale });
    fetch(`/api/questionnaire/definition?${params}`, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (response) => {
        if ([401, 402].includes(response.status)) {
          router.replace("/questionnaire/checkout");
          throw new Error("Please complete checkout before starting your audit.");
        }
        if (!response.ok) throw new Error("Questionnaire content could not be loaded.");
        return response.json() as Promise<QuestionnaireSnapshot>;
      })
      .then((loaded) => {
        const restoredScreenId = useQuestionnaireStore.getState().restoredScreenId;
        if (restoredScreenId) {
          setCurrentIndex(Math.max(0, loaded.screens.findIndex((item) => item.id === restoredScreenId)));
          useQuestionnaireStore.setState({ restoredScreenId: undefined });
        }
        setSnapshot(loaded);
        setQuestionnaireVersionId(loaded.id);
        setLoadError(null);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(error instanceof Error ? error.message : "Questionnaire content could not be loaded.");
      });
    return () => controller.abort();
  }, [locale, mounted, sessionId, setQuestionnaireVersionId, setCurrentIndex, router]);

  const activeSnapshot = snapshot ?? bundledQuestionnaireSnapshot;
  const screens = activeSnapshot.screens;
  const translation = activeSnapshot.translations[locale];
  const screen = screens[currentIndex] ?? screens[0];
  const totalQuestionCount = questionScreensFrom(screens).length;
  const questionNumber = useMemo(
    () =>
      screens
        .slice(0, currentIndex + 1)
        .filter((item) => item.type === "question").length,
    [currentIndex, screens],
  );

  useEffect(() => {
    if (!mounted || !snapshot) return;

    const timeout = window.setTimeout(() => {
      fetch("/api/questionnaire/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          email,
          answers,
          locale,
          completed: false,
          questionnaireVersionId: snapshot.id,
          currentScreenId: screen.id,
        }),
      }).catch(() => undefined);
    }, 900);

    return () => window.clearTimeout(timeout);
  }, [answers, email, locale, mounted, screen.id, sessionId, snapshot]);

  const valueIsEmpty = useCallback(() => {
    if (screen.type !== "question" || screen.optional) return false;
    const value = answers[screen.id];
    if (Array.isArray(value)) return value.length === 0;
    return !value || (typeof value === "string" && !value.trim());
  }, [answers, screen]);

  const finish = useCallback(async () => {
    setAnalyzing(true);

    try {
      const response = await fetch("/api/questionnaire/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          email,
          answers,
          locale,
          completed: true,
          questionnaireVersionId: activeSnapshot.id,
          currentScreenId: screen.id,
        }),
      });
      const data = (await response.json()) as { result?: SakanResult; error?: string };

      if (!response.ok || !data.result) {
        throw new Error(data.error || ui("analysisError"));
      }

      setResult(data.result);
      router.push("/questionnaire/result");
    } catch (error) {
      const message = error instanceof Error ? error.message : ui("analysisError");

      setAnalyzing(false);
      await Swal.fire({
        title: ui("analysisErrorTitle"),
        text: message,
        icon: "warning",
        ...sakanSwal,
      });
    }
  }, [activeSnapshot.id, answers, email, locale, router, screen.id, sessionId, setResult, ui]);

  const next = useCallback(async () => {
    if (valueIsEmpty()) {
      await Swal.fire({
        title: ui("validationTitle"),
        text: ui("validationText"),
        icon: "info",
        ...sakanSwal,
      });
      return;
    }

    if (currentIndex >= screens.length - 1) {
      await finish();
      return;
    }

    setCurrentIndex(currentIndex + 1);
  }, [currentIndex, finish, screens.length, setCurrentIndex, ui, valueIsEmpty]);

  const back = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  }, [currentIndex, setCurrentIndex]);

  useEffect(() => {
    if (!mounted || analyzing) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || document.querySelector("dialog[open]")) {
        return;
      }

      const typing = isTypingTarget(event.target);

      if (!typing && screen.type === "question" && screen.questionType !== "text") {
        const optionIndex =
          event.key === "0" ? 9 : /^[1-9]$/.test(event.key) ? Number(event.key) - 1 : -1;
        const option = screen.options?.[optionIndex];

        if (option) {
          event.preventDefault();

          if (screen.questionType === "single") {
            setAnswer(screen.id, option.id);
          } else {
            const currentValue = answers[screen.id];
            const selected = Array.isArray(currentValue) ? currentValue : [];
            setAnswer(
              screen.id,
              selected.includes(option.id)
                ? selected.filter((item) => item !== option.id)
                : [...selected, option.id],
            );
          }

          return;
        }
      }

      if (event.repeat || typing) return;

      if (event.key === "ArrowRight" || event.key === "PageDown" || event.key === "Enter") {
        event.preventDefault();
        void next();
      }

      if (event.key === "ArrowLeft" || event.key === "PageUp") {
        event.preventDefault();
        back();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [analyzing, answers, back, mounted, next, screen, setAnswer]);

  if (!mounted) {
    return null;
  }

  if (!snapshot) {
    return loadError ? (
      <SakanStatus title="Questionnaire unavailable" body={loadError}>
        <button type="button" onClick={() => window.location.reload()} className="sb-btn">
          Try again
        </button>
      </SakanStatus>
    ) : (
      <SakanStatus body="Loading your questionnaire…" busy />
    );
  }

  if (analyzing) {
    return <ReportWritingScreen />;
  }

  const copy = translation.screens[screen.id] ?? {};
  const sectionName = translation.sections[screen.sectionId] ?? screen.sectionId;
  const isWelcome = currentIndex === 0 && (screen.type === "intro" || screen.type === "insight");
  const isLast = currentIndex >= screens.length - 1;
  const progressCurrent = Math.max(questionNumber, 1);

  return (
    <main className="sb-page">
      <SakanTop>
        <LanguageSwitcher className="shrink-0" theme="sakan" />
      </SakanTop>

      <div className="sb-wrap flex flex-col gap-[22px] pb-16">
        {!isWelcome && (
          <ProgressBar
            current={progressCurrent}
            total={totalQuestionCount}
            label={ui("progress", { current: String(progressCurrent), total: String(totalQuestionCount) })}
          />
        )}

        <div key={screen.id} className="sb-fade-in flex flex-col gap-[22px]">
          {isWelcome ? (
            <WelcomeScreen
              eyebrow={copy.eyebrow}
              title={copy.title ?? screen.id}
              body={copy.body ?? ""}
              onBegin={() => { void next(); }}
            />
          ) : screen.type === "intro" || screen.type === "insight" ? (
            <SectionIntro
              eyebrow={copy.eyebrow ?? sectionName}
              title={copy.title ?? screen.id}
              body={copy.body ?? ""}
            />
          ) : screen.type === "featured" ? (
            <FeaturedReflectionScreen
              title={copy.title ?? screen.id}
              body={copy.body ?? ""}
              childhoodQuestionId={screen.childhoodQuestionId}
              sabotageQuestionId={screen.sabotageQuestionId}
              answers={answers}
              translation={translation}
            />
          ) : screen.type === "question" ? (
            <QuestionScreen
              screen={screen}
              value={answers[screen.id] as string | string[] | undefined}
              onChange={(value) => setAnswer(screen.id, value)}
              otherValue={typeof answers[`${screen.id}__other`] === "string" ? answers[`${screen.id}__other`] as string : ""}
              onOtherChange={(value) => setAnswer(`${screen.id}__other`, value)}
              copy={copy}
              section={sectionName}
            />
          ) : null}
          {currentIndex === 0 && !isWelcome && <AuditIntroVideo onContinue={() => { void next(); }} />}
        </div>

        {!isWelcome && (
          <nav className="mt-2 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={back}
              aria-keyshortcuts="ArrowLeft PageUp"
              disabled={currentIndex === 0}
              className="sb-btn sb-btn--text"
            >
              {common("back")}
            </button>
            <button
              type="button"
              onClick={() => { void next(); }}
              aria-keyshortcuts="Enter ArrowRight PageDown"
              aria-disabled={valueIsEmpty() || undefined}
              className="sb-btn"
            >
              {isLast ? ui("writeReport") : common("continue")}
            </button>
          </nav>
        )}
      </div>
    </main>
  );
}
