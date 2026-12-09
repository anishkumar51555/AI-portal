import type { Prisma } from "@prisma/client";
import { prisma } from "@/server/db";

export function listCompanies(userId: string) {
  return prisma.organization.findMany({
    where: { members: { some: { userId } } },
    orderBy: { name: "asc" },
    include: {
      members: { where: { userId } },
      workspaces: {
        orderBy: { name: "asc" },
        include: {
          installations: {
            orderBy: { createdAt: "desc" },
            include: {
              version: {
                select: {
                  version: true,
                  component: {
                    select: {
                      slug: true,
                      displayName: true,
                      deletedAt: true,
                      status: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });
}

export function createCompany(userId: string, name: string) {
  return prisma.organization.create({
    data: { name, members: { create: { userId, role: "OWNER" } } },
  });
}

export function listInvitations(userId: string) {
  return prisma.organizationInvitation.findMany({
    where: { userId, expiresAt: { gt: new Date() } },
    include: { organization: { select: { name: true } } },
  });
}

export function listAdoptionWorkspaces(userId: string) {
  return prisma.workspace.findMany({
    where: { organization: { members: { some: { userId } } } },
    select: { id: true, name: true, organization: { select: { name: true } } },
    orderBy: [{ organization: { name: "asc" } }, { name: "asc" }],
  });
}

export function withCompanyTransaction<T>(
  callback: (tx: Prisma.TransactionClient) => Promise<T>,
) {
  return prisma.$transaction(callback);
}
