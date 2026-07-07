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
          <div className="text-6xl mb-4">🩹</div>
          <h1 className="text-3xl font-bold text-gray-900 leading-tight">
            Detección y clasificación de heridas cutáneas
          </h1>
          <p className="text-lg text-gray-600 leading-relaxed">
            Sube una foto de la herida y recibe una clasificación preliminar
            para orientar tu decisión sobre buscar atención médica.
          </p>

          {/* Wound classes explanation */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 text-left space-y-2">
            <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-1">
              Clasifica 7 tipos de heridas
            </p>
            <ul className="text-gray-700 text-sm space-y-1 list-disc list-inside">
              <li>Abrasiones</li>
              <li>Hematomas</li>
              <li>Quemaduras</li>
              <li>Cortes</li>
              <li>Uñas encarnadas</li>
              <li>Laceraciones</li>
              <li>Heridas punzantes</li>
            </ul>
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
