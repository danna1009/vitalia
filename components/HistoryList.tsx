import type { AnalysisSummary } from "@/app/dashboard/DashboardClient";

const WOUND_DOT: Record<string, string> = {
  Abrasion: "bg-orange-400",
  Hematoma: "bg-purple-500",
  Quemadura: "bg-red-500",
  Corte: "bg-rose-500",
  "Una encarnada": "bg-amber-400",
  Laceracion: "bg-pink-500",
  "Herida punzante": "bg-red-700",
};
const DEFAULT_DOT = "bg-gray-400";

type Props = {
  analyses: AnalysisSummary[];
};

export function HistoryList({ analyses }: Props) {
  if (analyses.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <span className="text-5xl mb-4">📋</span>
        <h3 className="font-semibold text-gray-700 mb-1">Sin historial aún</h3>
        <p className="text-sm text-gray-400">
          Las evaluaciones aparecerán aquí.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-bold text-gray-900">
        Historial de evaluaciones
      </h2>
      {analyses.map((analysis) => {
        const dot = WOUND_DOT[analysis.woundClass] || DEFAULT_DOT;
        const date = new Date(analysis.createdAt);
        const formatted = date.toLocaleDateString("es-PE", {
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });

        return (
          <div
            key={analysis.id}
            className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm"
          >
            <div className="flex items-start gap-3">
              <span className={`w-3 h-3 rounded-full mt-1.5 flex-shrink-0 ${dot}`} />
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">
                      {analysis.patientName}
                    </p>
                    <p className="text-sm text-gray-600 mt-0.5 leading-snug">
                      {analysis.title}
                    </p>
                  </div>
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0 bg-gray-100 text-gray-700">
                    {analysis.woundClass}
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-2">{formatted}</p>
              </div>
            </div>

            {/* Recommendation preview */}
            <div className="mt-3 pl-6">
              <p className="text-xs text-gray-500 leading-relaxed line-clamp-2">
                {analysis.recommendation}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
