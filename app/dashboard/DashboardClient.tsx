"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { PhotoUpload } from "@/components/PhotoUpload";
import { ResultCard } from "@/components/ResultCard";
import { HistoryList } from "@/components/HistoryList";

export type AnalysisResult = {
  woundClass: string;
  confidence: number;
  title: string;
  description: string;
  recommendation: string;
  patientName: string;
};

export type AnalysisSummary = {
  id: string;
  patientName: string;
  woundClass: string;
  confidence: number;
  title: string;
  description: string;
  recommendation: string;
  createdAt: string;
};

type Props = {
  userName: string;
  analyses: AnalysisSummary[];
};

export function DashboardClient({ userName, analyses: initialAnalyses }: Props) {
  const [analyses, setAnalyses] = useState<AnalysisSummary[]>(initialAnalyses);
  const [currentResult, setCurrentResult] = useState<AnalysisResult | null>(null);
  const [view, setView] = useState<"upload" | "result" | "history">("upload");

  function handleResult(result: AnalysisResult, newAnalysis: AnalysisSummary) {
    setCurrentResult(result);
    setAnalyses([newAnalysis, ...analyses]);
    setView("result");
  }

  return (
    <main className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-4 py-4 sticky top-0 z-10">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">🩺</span>
            <span className="font-bold text-lg text-brand-700">Vitalia</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-500 hidden sm:block">
              Hola, {userName}
            </span>
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      {/* Tab bar */}
      <div className="bg-white border-b border-gray-200 px-4">
        <div className="max-w-lg mx-auto flex">
          <button
            onClick={() => setView("upload")}
            className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors ${
              view === "upload" || view === "result"
                ? "border-brand-600 text-brand-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            Nueva foto
          </button>
          <button
            onClick={() => setView("history")}
            className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors ${
              view === "history"
                ? "border-brand-600 text-brand-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            Historial ({analyses.length})
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 px-4 py-6">
        <div className="max-w-lg mx-auto">
          {view === "upload" && (
            <PhotoUpload onResult={handleResult} />
          )}
          {view === "result" && currentResult && (
            <div className="space-y-4">
              <ResultCard result={currentResult} />
              <button
                onClick={() => setView("upload")}
                className="w-full bg-white border border-gray-200 text-gray-700 font-medium py-3 rounded-xl hover:bg-gray-50 transition-colors"
              >
                Analizar otra foto
              </button>
            </div>
          )}
          {view === "history" && (
            <HistoryList analyses={analyses} />
          )}
        </div>
      </div>
    </main>
  );
}
