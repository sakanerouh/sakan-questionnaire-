"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Answers, SakanResult } from "./schemas";
import { migrateLegacyAnswers, QUESTIONNAIRE_STATE_VERSION } from "./questionnaireMigration";

type QuestionnaireState = {
  sessionId: string;
  email: string;
  /** From the "Before we begin" page, so it is still filled in after returning from Stripe. */
  firstName: string;
  answers: Answers;
  currentIndex: number;
  questionnaireVersionId?: string;
  restoredScreenId?: string;
  result?: SakanResult;
  setEmail: (email: string) => void;
  setFirstName: (firstName: string) => void;
  setAnswer: (id: string, value: string | string[]) => void;
  setCurrentIndex: (index: number) => void;
  setQuestionnaireVersionId: (id: string) => void;
  setResult: (result: SakanResult) => void;
  reset: () => void;
};

type PersistedQuestionnaireState = Pick<
  QuestionnaireState,
  "sessionId" | "email" | "firstName" | "answers" | "currentIndex" | "questionnaireVersionId" | "result"
>;

const createSessionId = () =>
  globalThis.crypto?.randomUUID?.() ?? `sakan-${Date.now()}`;

export const useQuestionnaireStore = create<QuestionnaireState>()(
  persist<QuestionnaireState, [], [], PersistedQuestionnaireState>(
    (set) => ({
      sessionId: createSessionId(),
      email: "",
      firstName: "",
      answers: {},
      currentIndex: 0,
      setEmail: (email) => set({ email }),
      setFirstName: (firstName) => set({ firstName }),
      setAnswer: (id, value) =>
        set((state) => ({ answers: { ...state.answers, [id]: value } })),
      setCurrentIndex: (currentIndex) => set({ currentIndex }),
      setQuestionnaireVersionId: (questionnaireVersionId) => set({ questionnaireVersionId }),
      setResult: (result) => set({ result }),
      reset: () =>
        set({
          sessionId: createSessionId(),
          email: "",
          firstName: "",
          answers: {},
          currentIndex: 0,
          questionnaireVersionId: undefined,
          restoredScreenId: undefined,
          result: undefined,
        }),
    }),
    {
      name: "sakanbody-audit-progress",
      version: QUESTIONNAIRE_STATE_VERSION,
      migrate: (persistedState) => {
        const state = persistedState as PersistedQuestionnaireState | undefined;
        return {
          ...state,
          answers: migrateLegacyAnswers(state?.answers ?? {}),
        } as PersistedQuestionnaireState;
      },
      partialize: (state) => ({
        sessionId: state.sessionId,
        email: state.email,
        firstName: state.firstName,
        answers: state.answers,
        currentIndex: state.currentIndex,
        questionnaireVersionId: state.questionnaireVersionId,
        result: state.result,
      }),
    },
  ),
);

export const reportStorageKey = (id: string) => `sakanbody-report-${id}`;
