import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { encryptField } from "@/lib/crypto";

// Las 7 clases corresponden exactamente a las categorias del dataset
// "conjunto_de_datos_de_herida" (Kaggle, Pratomo 2023) usado para entrenar
// el modelo U-Net+ResNet50 (segmentacion) y ResNet18 (clasificacion) del
// proyecto (ver Seccion 3.1 del documento). El orden coincide con
// full_dataset.class_to_idx del notebook de entrenamiento.
export const WOUND_CLASSES = [
  "Abrasion",
  "Hematoma",
  "Quemadura",
  "Corte",
  "Una encarnada",
  "Laceracion",
  "Herida punzante",
] as const;

export type WoundClass = (typeof WOUND_CLASSES)[number];

const INFERENCE_SERVICE_URL =
  process.env.INFERENCE_SERVICE_URL || "http://localhost:8000";

type InferenceResponse = {
  wound_class: WoundClass;
  confidence: number;
  coverage_pct: number;
  class_probabilities: Record<string, number>;
};

type AnalysisResult = {
  woundClass: WoundClass;
  confidence: number;
  title: string;
  description: string;
  recommendation: string;
};

// Texto de apoyo generado localmente a partir de la clase, confianza y
// cobertura devueltas por el modelo (el pipeline U-Net + ResNet18 no genera
// lenguaje natural, a diferencia del reemplazo temporal con Groq).
const WOUND_INFO: Record<
  WoundClass,
  { title: string; noun: string; recommendation: string }
> = {
  Abrasion: {
    title: "Posible abrasion",
    noun: "una abrasion (herida superficial producida por friccion)",
    recommendation:
      "Limpia la zona con agua y jabon suave y cubre con un aposito esteril. Consulta a un profesional de salud si aparecen signos de infeccion (enrojecimiento, calor, pus).",
  },
  Hematoma: {
    title: "Posible hematoma",
    noun: "un hematoma (lesion interna producida por un golpe)",
    recommendation:
      "Aplica frio local durante las primeras 24-48 horas y mantiene la zona en reposo. Consulta a un profesional si el hematoma crece rapidamente o hay dolor intenso.",
  },
  Quemadura: {
    title: "Posible quemadura",
    noun: "una quemadura (lesion producida por calor, quimicos o electricidad)",
    recommendation:
      "Enfria la zona con agua corriente (no helada) durante varios minutos y cubre con un aposito limpio, sin reventar ampollas. Busca atencion medica si la quemadura es extensa o profunda.",
  },
  Corte: {
    title: "Posible corte",
    noun: "un corte (herida producida por un objeto afilado)",
    recommendation:
      "Presiona con un paño limpio para controlar el sangrado, limpia con agua y cubre con un aposito esteril. Acude a un centro de salud si el corte es profundo, no deja de sangrar o afecta una articulacion.",
  },
  "Una encarnada": {
    title: "Posible una encarnada",
    noun: "una una encarnada (inflamacion por crecimiento incorrecto de la uña)",
    recommendation:
      "Remoja la zona en agua tibia y evita cortar la uña en exceso. Consulta a un podologo o medico si hay dolor intenso, pus o enrojecimiento extendido.",
  },
  Laceracion: {
    title: "Posible laceracion",
    noun: "una laceracion (desgarro irregular en la piel)",
    recommendation:
      "Limpia la herida con agua y cubre con un aposito esteril, evitando que se contamine. Busca atencion medica si los bordes estan muy separados o hay sangrado abundante.",
  },
  "Herida punzante": {
    title: "Posible herida punzante",
    noun: "una herida punzante (lesion profunda producida por un objeto puntiagudo)",
    recommendation:
      "No extraigas objetos incrustados, cubre sin presionar y busca atencion medica de inmediato: este tipo de herida tiene alto riesgo de infeccion profunda.",
  },
};

function buildAnalysis(inference: InferenceResponse): AnalysisResult {
  const info = WOUND_INFO[inference.wound_class];
  const confidencePct = Math.round(inference.confidence * 100);

  let description = `El modelo detecto un patron compatible con ${info.noun}, cubriendo aproximadamente ${inference.coverage_pct.toFixed(1)}% del area analizada, con ${confidencePct}% de confianza.`;
  if (inference.confidence < 0.4) {
    description += " La confianza es baja: se recomienda evaluacion presencial para confirmar el tipo de lesion.";
  }

  return {
    woundClass: inference.wound_class,
    confidence: inference.confidence,
    title: info.title,
    description,
    recommendation: info.recommendation,
  };
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const userId = (session.user as { id?: string }).id;
  if (!userId) {
    return NextResponse.json({ error: "Sesion invalida." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { imageBase64, patientName } = body;

    if (!imageBase64 || !patientName) {
      return NextResponse.json({ error: "Faltan datos." }, { status: 400 });
    }

    if (typeof imageBase64 !== "string" || imageBase64.length > 8_000_000) {
      return NextResponse.json({ error: "Imagen demasiado grande." }, { status: 400 });
    }

    let inferenceRes: Response;
    try {
      inferenceRes = await fetch(`${INFERENCE_SERVICE_URL}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image_base64: imageBase64 }),
      });
    } catch {
      return NextResponse.json(
        {
          error:
            "No se pudo conectar con el servicio de inferencia (U-Net + ResNet18). " +
            "Verifica que este corriendo en " +
            INFERENCE_SERVICE_URL +
            " (ver SETUP.md, seccion 5).",
        },
        { status: 503 }
      );
    }

    if (!inferenceRes.ok) {
      const detail = await inferenceRes.text();
      return NextResponse.json(
        { error: `Error del servicio de inferencia: ${detail.slice(0, 200)}` },
        { status: 502 }
      );
    }

    const inference = (await inferenceRes.json()) as InferenceResponse;
    const analysis = buildAnalysis(inference);

    const saved = await prisma.analysis.create({
      data: {
        userId,
        patientName: encryptField(patientName),
        imageBase64: imageBase64.slice(0, 100) + "...",
        woundClass: analysis.woundClass,
        confidence: analysis.confidence,
        title: analysis.title,
        description: analysis.description,
        recommendation: analysis.recommendation,
      },
    });

    return NextResponse.json({
      id: saved.id,
      patientName,
      woundClass: analysis.woundClass,
      confidence: analysis.confidence,
      title: analysis.title,
      description: analysis.description,
      recommendation: analysis.recommendation,
      createdAt: saved.createdAt.toISOString(),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[analyze]", msg);
    return NextResponse.json({ error: `Error: ${msg.slice(0, 150)}` }, { status: 500 });
  }
}
