import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 text-center">
      <span className="text-5xl mb-4">🔍</span>
      <h2 className="text-2xl font-bold text-gray-900 mb-2">Página no encontrada</h2>
      <p className="text-gray-500 mb-6">La página que buscas no existe.</p>
      <Link
        href="/"
        className="bg-brand-600 hover:bg-brand-700 text-white font-medium px-6 py-3 rounded-xl transition-colors"
      >
        Volver al inicio
      </Link>
    </div>
  );
}
