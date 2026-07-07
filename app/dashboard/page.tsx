import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { decryptField } from "@/lib/crypto";
import { redirect } from "next/navigation";
import { DashboardClient } from "./DashboardClient";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");

  const userId = (session.user as { id?: string }).id;
  if (!userId) redirect("/login");

  const analyses = await prisma.analysis.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: {
      id: true,
      patientName: true,
      woundClass: true,
      confidence: true,
      title: true,
      description: true,
      recommendation: true,
      createdAt: true,
    },
  });

  const serialized = analyses.map((a) => ({
    ...a,
    patientName: decryptField(a.patientName),
    createdAt: a.createdAt.toISOString(),
  }));

  return (
    <DashboardClient
      userName={session.user.name || "Cuidador"}
      analyses={serialized}
    />
  );
}
