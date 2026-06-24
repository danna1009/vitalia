import type { AnalysisResult } from "@/app/dashboard/DashboardClient";

const LEVELS = {
  green: {
    bg: "bg-green-50",
    border: "border-green-200",
    dot: "bg-green-500",
    badge: "bg-green-100 text-green-800",
    label: "Sin riesgo visible",
    emoji: "✅",
  },
  yellow: {
    bg: "bg-yellow-50",
    border: "border-yellow-200",
    dot: "bg-yellow-400",
    badge: "bg-yellow-100 text-yellow-800",
    label: "Revisar pronto",
    emoji: "⚠️",
  },
  red: {
    bg: "bg-red-50",
    border: "border-red-200",
    dot: "bg-red-500",
    badge: "bg-red-100 text-red-800",
    label: "Consultar médico urgente",
    emoji: "🚨",
  },
};

type Props = {
  result: AnalysisResult;
};

export function ResultCard({ result }: Props) {
  const style = LEVELS[result.level] || LEVELS.yellow;

  return (
    <div className={`rounded-2xl border ${style.border} ${style.bg} overflow-hidden`}>
      {/* Header */}
      <div className="px-5 py-4 flex items-start gap-4 border-b border-current border-opacity-10">
        <span className="text-4xl leading-none mt-0.5">{style.emoji}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${style.badge}`}>
              {style.label}
            </span>
          </div>
          <h3 className="font-bold text-gray-900 text-lg leading-tight">
            {result.title}
          </h3>
          <p className="text-sm text-gray-500 mt-0.5">
            Paciente: {result.patientName}
          </p>
        </div>
      </div>

      {/* Body */}
      <div className="px-5 py-4 space-y-4">
        <div>
          <p className="text-sm font-medium text-gray-500 mb-1">Observación</p>
          <p className="text-gray-800 text-sm leading-relaxed">{result.description}</p>
        </div>

        <div className="bg-white bg-opacity-60 rounded-xl px-4 py-3 border border-white border-opacity-80">
          <p className="text-sm font-medium text-gray-500 mb-1">
            Recomendación
          </p>
          <p className="text-gray-800 text-sm leading-relaxed font-medium">
            {result.recommendation}
          </p>
        </div>
      </div>

      {/* Footer */}
      <div className="px-5 pb-4">
        <p className="text-xs text-gray-400 text-center">
          Este resultado es de apoyo preventivo y no reemplaza el criterio médico profesional.
        </p>
      </div>
    </div>
  );
}
