import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const provisionSchema = z.object({
  subscriptionId: z.string().transform((val) => BigInt(val)),
  action: z.enum(["PROVISION", "ACTIVATE", "SUSPEND", "REACTIVATE", "UPDATE_PLAN", "REVOKE", "STATUS"]),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    if (!["MASTER", "ADMIN", "DEVELOPER"].includes(session.user.role)) {
      return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
    }

    const body = await request.json();
    const validated = provisionSchema.parse(body);

    const subscription = await prisma.subscription.findUnique({
      where: { id: validated.subscriptionId },
      include: {
        client: true,
        project: { include: { integration: true } },
        plan: true,
      },
    });

    if (!subscription) {
      return NextResponse.json({ error: "Assinatura não encontrada" }, { status: 404 });
    }

    const project = subscription.project;
    const integration = project?.integration;

    if (!integration) {
      return NextResponse.json(
        { error: "Integração não configurada para este projeto", manual: true },
        { status: 400 }
      );
    }

    // For manual trigger, create provisioning job
    const job = await prisma.provisioningJob.create({
      data: {
        subscriptionId: validated.subscriptionId,
        projectId: project.id,
        action: validated.action,
        status: "PENDING",
        payload: { triggeredBy: "manual", triggeredByUser: session.user.id } as any,
      },
    });

    // Add to queue for processing
    // In production, you'd add to BullMQ queue here
    // await provisioningQueue.add("provision", { ...job.data, id: job.id.toString() });

    return NextResponse.json({
      jobId: job.id.toString(),
      status: "queued",
      message: "Job de provisionamento enfileirado",
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Dados inválidos", details: error.errors }, { status: 400 });
    }
    console.error("Error creating provisioning job:", error);
    return NextResponse.json({ error: "Erro ao criar job de provisionamento" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const subscriptionId = searchParams.get("subscriptionId");
    const projectId = searchParams.get("projectId");

    if (subscriptionId) {
      const jobs = await prisma.provisioningJob.findMany({
        where: { subscriptionId: BigInt(subscriptionId) },
        orderBy: { createdAt: "desc" },
        take: 20,
      });
      return NextResponse.json({ jobs });
    }

    if (projectId) {
      const jobs = await prisma.provisioningJob.findMany({
        where: { projectId: BigInt(projectId) },
        orderBy: { createdAt: "desc" },
        take: 20,
      });
      return NextResponse.json({ jobs });
    }

    return NextResponse.json({ error: "subscriptionId ou projectId obrigatório" }, { status: 400 });
  } catch (error) {
    console.error("Error fetching provisioning jobs:", error);
    return NextResponse.json({ error: "Erro ao buscar jobs" }, { status: 500 });
  }
}