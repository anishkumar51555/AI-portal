import { withCompanyTransaction } from "@/server/repositories/company.repository";

export {
  createCompany,
  listAdoptionWorkspaces,
  listCompanies,
  listInvitations,
} from "@/server/repositories/company.repository";

export async function inviteToCompany(
  userId: string,
  organizationId: string,
  githubLogin: string,
) {
  return withCompanyTransaction(async (tx) => {
    const membership = await tx.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId, userId } },
    });
    if (membership?.role !== "OWNER" && membership?.role !== "ADMIN") return false;
    const invitee = await tx.user.findFirst({
      where: { githubLogin: { equals: githubLogin, mode: "insensitive" } },
      select: { id: true },
    });
    if (!invitee) return false;
    if (
      await tx.organizationMember.findUnique({
        where: { organizationId_userId: { organizationId, userId: invitee.id } },
      })
    )
      return false;
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await tx.organizationInvitation.upsert({
      where: { organizationId_userId: { organizationId, userId: invitee.id } },
      create: { organizationId, userId: invitee.id, expiresAt },
      update: { expiresAt },
    });
    return true;
  });
}

export async function acceptInvitation(userId: string, organizationId: string) {
  return withCompanyTransaction(async (tx) => {
    const invitation = await tx.organizationInvitation.deleteMany({
      where: { userId, organizationId, expiresAt: { gt: new Date() } },
    });
    if (!invitation.count) return false;
    await tx.organizationMember.createMany({
      data: { organizationId, userId },
      skipDuplicates: true,
    });
    return true;
  });
}

export async function createWorkspace(
  userId: string,
  organizationId: string,
  name: string,
) {
  return withCompanyTransaction(async (tx) => {
    const membership = await tx.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId, userId } },
    });
    if (membership?.role !== "OWNER" && membership?.role !== "ADMIN") return false;
    const result = await tx.workspace.createMany({
      data: { organizationId, name },
      skipDuplicates: true,
    });
    return result.count > 0;
  });
}

export async function adoptVersion(
  userId: string,
  workspaceId: string,
  slug: string,
  number: string,
) {
  return withCompanyTransaction(async (tx) => {
    const workspace = await tx.workspace.findFirst({
      where: { id: workspaceId, organization: { members: { some: { userId } } } },
      select: { organizationId: true },
    });
    const version = await tx.componentVersion.findFirst({
      where: {
        version: number,
        component: { slug, deletedAt: null, status: { not: "SUSPENDED" } },
      },
      select: { id: true, componentId: true, checksumSha256: true },
    });
    if (!workspace || !version) return { status: "unavailable" };
    const result = await tx.componentInstallation.createMany({
      data: {
        workspaceId,
        versionId: version.id,
        installedById: userId,
        componentId: version.componentId,
        checksumSha256: version.checksumSha256,
      },
      skipDuplicates: true,
    });
    return {
      status: result.count ? "adopted" : "duplicate",
      organizationId: workspace.organizationId,
    };
  });
}
