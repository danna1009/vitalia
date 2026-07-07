"use client";

import { useState, useRef } from "react";
import type { AnalysisResult, AnalysisSummary } from "@/app/dashboard/DashboardClient";

type Props = {
  onResult: (result: AnalysisResult, summary: AnalysisSummary) => void;
};

// Resize & compress image to JPEG ≤ 4 MB (Anthropic limit is 5 MB)
async function compressImage(file: File): Promise<{ base64: string; mime: "image/jpeg" }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      const MAX_SIDE = 1600; // px — good enough for dermatology-style analysis
      let { width, height } = img;

      if (width > MAX_SIDE || height > MAX_SIDE) {
        if (width > height) {
          height = Math.round((height * MAX_SIDE) / width);
          width = MAX_SIDE;
        } else {
          width = Math.round((width * MAX_SIDE) / height);
          height = MAX_SIDE;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) { reject(new Error("canvas")); return; }

      ctx.drawImage(img, 0, 0, width, height);

      // Try progressively lower quality until under 4 MB (base64 ~5.3 MB)
      const MAX_B64 = 4_000_000;
      let quality = 0.82;
      let dataUrl = canvas.toDataURL("image/jpeg", quality);

      while (dataUrl.length > MAX_B64 && quality > 0.3) {
        quality -= 0.08;
        dataUrl = canvas.toDataURL("image/jpeg", quality);
      }

      if (dataUrl.length > MAX_B64) {
        // Last resort: halve resolution
        canvas.width = Math.round(width / 2);
        canvas.height = Math.round(height / 2);
        const ctx2 = canvas.getContext("2d")!;
        ctx2.drawImage(img, 0, 0, canvas.width, canvas.height);
        dataUrl = canvas.toDataURL("image/jpeg", 0.75);
      }

      resolve({ base64: dataUrl.split(",")[1], mime: "image/jpeg" });
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("No se pudo leer la imagen."));
    };

    img.src = objectUrl;
  });
}

export function PhotoUpload({ onResult }: Props) {
  const [patientName, setPatientName] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/") && !file.name.match(/\.(jpe?g|png|webp|heic|heif|gif)$/i)) {
      setError("Por favor selecciona una imagen (JPG, PNG, WEBP).");
      return;
    }

    if (file.size > 30 * 1024 * 1024) {
      setError("La imagen es demasiado grande. Máximo 30 MB.");
      return;
    }

    setError("");

    // Show quick preview from original file
    const previewUrl = URL.createObjectURL(file);
    setPreview(previewUrl);
    setImageBase64(null); // clear while compressing

    try {
      const { base64 } = await compressImage(file);
      setImageBase64(base64);
    } catch {
      setError("No se pudo procesar la imagen. Intenta con otra foto.");
      setPreview(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!imageBase64 || !patientName.trim()) return;

    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64,
          imageMime: "image/jpeg",
          patientName: patientName.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Error al analizar la imagen.");
      }

      onResult(
        {
          woundClass: data.woundClass,
          confidence: data.confidence,
          title: data.title,
          description: data.description,
          recommendation: data.recommendation,
          patientName: data.patientName,
        },
        {
          id: data.id,
          patientName: data.patientName,
          woundClass: data.woundClass,
          confidence: data.confidence,
          title: data.title,
          description: data.description,
          recommendation: data.recommendation,
          createdAt: data.createdAt,
        }
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error inesperado.");
    } finally {
      setLoading(false);
    }
  }

  function clearImage() {
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setImageBase64(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  const isReady = !!imageBase64 && !!patientName.trim();

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Nueva evaluación</h2>
        <p className="text-sm text-gray-500">
          Toma una foto clara de la herida con buena iluminación.
        </p>
      </div>

      {/* Patient name */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          Nombre del paciente
        </label>
        <input
          type="text"
          required
          value={patientName}
          onChange={(e) => setPatientName(e.target.value)}
          className="w-full border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
          placeholder="Ej. Juan García"
        />
      </div>

      {/* Photo area */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          Foto de la herida
        </label>

        {!preview ? (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full border-2 border-dashed border-gray-300 rounded-2xl p-8 flex flex-col items-center gap-3 hover:border-brand-400 hover:bg-brand-50 transition-colors text-center"
          >
            <span className="text-4xl">📷</span>
            <div>
              <p className="font-medium text-gray-700">Toca para subir foto</p>
              <p className="text-sm text-gray-400 mt-1">JPG, PNG, WEBP · cualquier tamaño</p>
            </div>
          </button>
        ) : (
          <div className="relative rounded-2xl overflow-hidden bg-gray-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={preview}
              alt="Vista previa de la herida"
              className="w-full max-h-72 object-cover"
            />
            {/* Compression indicator */}
            {!imageBase64 && (
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                <span className="text-white text-sm font-medium">Procesando imagen…</span>
              </div>
            )}
            <button
              type="button"
              onClick={clearImage}
              className="absolute top-2 right-2 bg-white rounded-full p-1.5 shadow-md hover:bg-gray-100 transition-colors"
              aria-label="Eliminar imagen"
            >
              <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={handleFileChange}
        />
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Tips */}
      <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3">
        <p className="text-xs font-medium text-blue-800 mb-1">Consejos para una buena foto:</p>
        <ul className="text-xs text-blue-700 space-y-0.5 list-disc list-inside">
          <li>Buena iluminación (luz natural o lámpara)</li>
          <li>Foto clara, sin desenfoque, tomada de cerca</li>
          <li>Encuadra toda la herida y algo de piel alrededor</li>
        </ul>
      </div>

      <button
        type="submit"
        disabled={!isReady || loading}
        className="w-full bg-brand-600 hover:bg-brand-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-semibold py-4 rounded-xl transition-colors text-base"
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Analizando…
          </span>
        ) : (
          "Analizar foto"
        )}
      </button>
    </form>
  );
}
