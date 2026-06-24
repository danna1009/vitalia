import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function Home() {
  const session = await getServerSession(authOptions);
  if (session) redirect("/dashboard");

  return (
    <main className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-4 py-4">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🩺</span>
            <span className="font-bold text-xl text-brand-700">Vitalia</span>
          </div>
          <Link
            href="/login"
            className="text-brand-600 font-medium text-sm hover:text-brand-700"
          >
            Iniciar sesión
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="flex-1 flex flex-col items-center justify-center px-4 py-12 text-center">
        <div className="max-w-lg mx-auto space-y-6">
          <div className="text-6xl mb-4">🦶</div>
          <h1 className="text-3xl font-bold text-gray-900 leading-tight">
            Monitoreo preventivo del pie diabético
          </h1>
          <p className="text-lg text-gray-600 leading-relaxed">
            Sube una foto del pie de tu familiar y recibe una evaluación
            inmediata de alerta para saber si debes consultar al médico.
          </p>

          {/* Traffic light explanation */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 text-left space-y-3">
            <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
              Resultado en semáforo
            </p>
            <div className="flex items-center gap-3">
              <span className="w-4 h-4 rounded-full bg-green-500 flex-shrink-0" />
              <span className="text-gray-700">
                <strong>Verde</strong> — Sin señales visibles de riesgo
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-4 h-4 rounded-full bg-yellow-400 flex-shrink-0" />
              <span className="text-gray-700">
                <strong>Amarillo</strong> — Revisar con tu médico pronto
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-4 h-4 rounded-full bg-red-500 flex-shrink-0" />
              <span className="text-gray-700">
                <strong>Rojo</strong> — Consultar médico urgente
              </span>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <Link
              href="/register"
              className="block w-full bg-brand-600 hover:bg-brand-700 text-white font-semibold py-4 px-6 rounded-xl transition-colors text-center text-lg"
            >
              Comenzar gratis
            </Link>
            <Link
              href="/login"
              className="block w-full bg-white hover:bg-gray-50 text-gray-700 font-medium py-4 px-6 rounded-xl border border-gray-200 transition-colors text-center"
            >
              Ya tengo cuenta
            </Link>
          </div>

          <p className="text-xs text-gray-400 px-4">
            Esta herramienta es de apoyo preventivo. No reemplaza el diagnóstico
            médico profesional.
          </p>
        </div>
      </section>
    </main>
  );
}
