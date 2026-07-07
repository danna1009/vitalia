import type { AnalysisResult } from "@/app/dashboard/DashboardClient";

// Estilo visual por clase de herida. No representa gravedad clinica,
// solo ayuda a distinguir visualmente cada categoria en la interfaz.
const WOUND_STYLES: Record<
  string,
  { bg: string; border: string; badge: string; emoji: string }
> = {
  Abrasion: {
    bg: "bg-orange-50",
    border: "border-orange-200",
    badge: "bg-orange-100 text-orange-800",
    emoji: "🩹",
  },
  Hematoma: {
    bg: "bg-purple-50",
    border: "border-purple-200",
    badge: "bg-purple-100 text-purple-800",
    emoji: "🟣",
  },
  Quemadura: {
    bg: "bg-red-50",
    border: "border-red-200",
    badge: "bg-red-100 text-red-800",
    emoji: "🔥",
  },
  Corte: {
    bg: "bg-rose-50",
    border: "border-rose-200",
    badge: "bg-rose-100 text-rose-800",
    emoji: "🩸",
  },
  "Una encarnada": {
    bg: "bg-amber-50",
    border: "border-amber-200",
    badge: "bg-amber-100 text-amber-800",
    emoji: "💅",
  },
  Laceracion: {
    bg: "bg-pink-50",
    border: "border-pink-200",
    badge: "bg-pink-100 text-pink-800",
    emoji: "🩹",
  },
  "Herida punzante": {
    bg: "bg-red-50",
    border: "border-red-300",
    badge: "bg-red-100 text-red-900",
    emoji: "⚠️",
  },
};

const DEFAULT_STYLE = {
  bg: "bg-gray-50",
  border: "border-gray-200",
  badge: "bg-gray-100 text-gray-800",
  emoji: "🩹",
};

type Props = {
  result: AnalysisResult;
};

export function ResultCard({ result }: Props) {
  const style = WOUND_STYLES[result.woundClass] || DEFAULT_STYLE;
  const confidencePct = Math.round(result.confidence * 100);

  return (
    <div className={`rounded-2xl border ${style.border} ${style.bg} overflow-hidden`}>
      {/* Header */}
      <div className="px-5 py-4 flex items-start gap-4 border-b border-current border-opacity-10">
        <span className="text-4xl leading-none mt-0.5">{style.emoji}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${style.badge}`}>
              {result.woundClass}
            </span>
            <span className="text-xs text-gray-500">
              Confianza: {confidencePct}%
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
