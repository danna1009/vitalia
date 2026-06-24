import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Groq from "groq-sdk";

if (process.env.NODE_ENV === "development") {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
}

const PROMPT = `Eres un asistente de salud especializado en prevención de complicaciones del pie diabético.
Ayudas a cuidadores familiares en Trujillo, Perú a identificar señales de alerta tempranas.
No eres médico y no haces diagnósticos. Tu rol es orientar preventivamente.

Analiza la imagen del pie y evalúa:
- Cambios de coloración (enrojecimiento, palidez, manchas oscuras)
- Hinchazón o edema visible
- Heridas, úlceras, ampollas o llagas
- Piel reseca, escamosa o grietas profundas
- Cambios en uñas (engrosamiento, decoloración)
- Signos de infección (pus, costras, enrojecimiento alrededor de herida)

Responde SOLO con JSON válido, sin texto ni markdown adicional:
{
  "level": "green",
  "title": "Título breve máx 60 caracteres",
  "description": "2-3 oraciones describiendo lo observado, tono empático",
  "recommendation": "Acción concreta para el cuidador, 1-2 oraciones"
}

Niveles:
- "green": pie saludable, sin señales de riesgo visibles
- "yellow": señales leves que merecen atención médica en los próximos días
- "red": señales urgentes que requieren consulta médica inmediata

Si la imagen no muestra un pie claramente, usa "yellow" e indícalo en description.`;

type AnalysisResult = {
  level: "green" | "yellow" | "red";
  title: string;
  description: string;
  recommendation: string;
};

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const userId = (session.user as { id?: string }).id;
  if (!userId) {
    return NextResponse.json({ error: "Sesión inválida." }, { status: 401 });
  }

  if (!process.env.GROQ_API_KEY) {
    return NextResponse.json(
      { error: "Falta GROQ_API_KEY en .env.local — obtén una gratis en console.groq.com" },
      { status: 503 }
    );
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

    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

    const chat = await groq.chat.completions.create({
      model: "meta-llama/llama-4-scout-17b-16e-instruct",
      temperature: 0.2,
      max_tokens: 600,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: PROMPT },
            { type: "text", text: `Paciente: ${patientName}. Analiza la imagen y devuelve el JSON.` },
            {
              type: "image_url",
              image_url: { url: `data:image/jpeg;base64,${imageBase64}` },
            },
          ],
        },
      ],
    });

    const rawText = chat.choices[0]?.message?.content ?? "";

    let analysis: AnalysisResult;
    try {
      const match = rawText.match(/\{[\s\S]*?\}/);
      if (!match) throw new Error("No JSON");
      analysis = JSON.parse(match[0]);
      if (!["green", "yellow", "red"].includes(analysis.level)) analysis.level = "yellow";
      if (!analysis.title) analysis.title = "Evaluación completada";
      if (!analysis.description) analysis.description = rawText.slice(0, 250);
      if (!analysis.recommendation) analysis.recommendation = "Consulta con tu médico ante cualquier duda.";
    } catch {
      analysis = {
        level: "yellow",
        title: "Resultado no estructurado",
        description: rawText.slice(0, 250) || "No se pudo procesar la respuesta.",
        recommendation: "Consulta con tu médico si tienes dudas sobre el estado del pie.",
      };
    }

    const saved = await prisma.analysis.create({
      data: {
        userId,
        patientName,
        imageBase64: imageBase64.slice(0, 100) + "...",
        level: analysis.level,
        title: analysis.title,
        description: analysis.description,
        recommendation: analysis.recommendation,
      },
    });

    return NextResponse.json({
      id: saved.id,
      patientName,
      level: analysis.level,
      title: analysis.title,
      description: analysis.description,
      recommendation: analysis.recommendation,
      createdAt: saved.createdAt.toISOString(),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[analyze]", msg);

    if (msg.includes("401") || msg.includes("invalid_api_key") || msg.includes("Incorrect API key")) {
      return NextResponse.json(
        { error: "API key de Groq inválida. Verifica GROQ_API_KEY en .env.local" },
        { status: 500 }
      );
    }
    if (msg.includes("429") || msg.includes("rate_limit")) {
      return NextResponse.json(
        { error: "Límite de Groq alcanzado. Espera un momento e intenta de nuevo." },
        { status: 429 }
      );
    }
    if (msg.includes("fetch failed") || msg.includes("certificate")) {
      return NextResponse.json(
        { error: "Error de red. Reinicia el servidor con start-dev.bat" },
        { status: 502 }
      );
    }

    return NextResponse.json(
      { error: `Error: ${msg.slice(0, 150)}` },
      { status: 500 }
    );
  }
}
