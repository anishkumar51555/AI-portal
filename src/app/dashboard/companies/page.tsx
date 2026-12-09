import Link from "next/link";
import { Button } from "@/components/ui/button";
import { requireAuth } from "@/server/auth/guards";
import { listCompanies, listInvitations } from "@/server/services/company.service";
import {
  acceptAction,
  createCompanyAction,
  createWorkspaceAction,
  inviteAction,
} from "./actions";

const messages: Record<string, string> = {
  company: "Company created.",
  inviteUnavailable:
    "The invitation could not be created. Check that the person has signed in and is eligible to join.",
  invited: "Invitation sent in the portal.",
  joined: "You joined the company.",
  workspace: "Workspace created.",
  adopted: "Component version recorded.",
  duplicate: "This workspace already tracks a version of that component.",
  invalid: "Check the form and try again.",
  unavailable: "This action is no longer available.",
  workspaceUnavailable:
    "This workspace could not be created. Check your access and whether the name is already used.",
};

const field = "rounded-md border bg-background px-3 py-2 text-sm";

export const metadata = { title: "Companies" };

export default async function CompaniesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; company?: string }>;
}) {
  const user = await requireAuth();
  const { status, company } = await searchParams;
  const [companies, invitations] = await Promise.all([
    listCompanies(user.id),
    listInvitations(user.id),
  ]);
  const selected = companies.find((entry) => entry.id === company) ?? companies[0];

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-8 px-6 py-12">
      <header>
        <Link href="/dashboard" className="text-sm underline">
          My components
        </Link>
        <h1 className="mt-2 text-3xl font-semibold">Companies</h1>
      </header>
      {status && Object.hasOwn(messages, status) ? (
        <p role="status">{messages[status]}</p>
      ) : null}
      <form action={createCompanyAction} className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm">
          Company name
          <input className={field} name="name" required maxLength={80} />
        </label>
        <Button type="submit">Create company</Button>
      </form>
      {invitations.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Invitations</h2>
          {invitations.map((invitation) => (
            <form
              key={invitation.organizationId}
              action={acceptAction}
              className="flex items-center gap-3"
            >
              <input
                type="hidden"
                name="organizationId"
                value={invitation.organizationId}
              />
              <span>{invitation.organization.name}</span>
              <Button type="submit" variant="outline">
                Join
              </Button>
            </form>
          ))}
        </section>
      ) : null}
      {selected ? (
        <>
          <nav aria-label="Switch company" className="flex flex-wrap gap-2">
            {companies.map((entry) => (
              <Link
                key={entry.id}
                href={`?company=${entry.id}`}
                className="aria-[current=page]:bg-muted rounded-md border px-3 py-2 text-sm"
                aria-current={entry.id === selected.id ? "page" : undefined}
              >
                {entry.name}
              </Link>
            ))}
          </nav>
          <section className="space-y-4">
            <h2 className="text-2xl font-semibold">{selected.name}</h2>
            {selected.members.some(({ role }) => role === "OWNER" || role === "ADMIN") ? (
              <div className="flex flex-wrap gap-4">
                <form action={inviteAction} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="organizationId" value={selected.id} />
                  <label className="grid gap-1 text-sm">
                    GitHub username
                    <input className={field} name="githubLogin" required maxLength={39} />
                  </label>
                  <Button type="submit" variant="outline">
                    Invite
                  </Button>
                </form>
                <form
                  action={createWorkspaceAction}
                  className="flex flex-wrap items-end gap-2"
                >
                  <input type="hidden" name="organizationId" value={selected.id} />
                  <label className="grid gap-1 text-sm">
                    Workspace name
                    <input className={field} name="name" required maxLength={80} />
                  </label>
                  <Button type="submit" variant="outline">
                    Create workspace
                  </Button>
                </form>
              </div>
            ) : null}
          </section>
          <section className="space-y-4">
            <h2 className="text-xl font-semibold">Workspaces</h2>
            {selected.workspaces.length === 0 ? <p>No workspaces yet.</p> : null}
            {selected.workspaces.map((workspace) => (
              <article key={workspace.id} className="space-y-3 rounded-lg border p-4">
                <h3 className="font-semibold">{workspace.name}</h3>
                {workspace.installations.length === 0 ? (
                  <p className="text-sm">
                    Choose a version from the{" "}
                    <Link className="underline" href="/catalog">
                      catalog
                    </Link>
                    .
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {workspace.installations.map(
                      ({ componentId, checksumSha256, version }) => (
                        <li key={componentId} className="space-y-1 text-sm">
                          <p>
                            {version.component.displayName} · v{version.version}
                          </p>
                          <p className="text-muted-foreground break-all">
                            SHA-256 {checksumSha256}
                          </p>
                          {version.component.deletedAt ||
                          version.component.status === "SUSPENDED" ? (
                            <p>Download unavailable</p>
                          ) : (
                            <a
                              className="underline"
                              href={`/api/components/${version.component.slug}/versions/${version.version}/download`}
                            >
                              Download pinned version
                            </a>
                          )}
                        </li>
                      ),
                    )}
                  </ul>
                )}
              </article>
            ))}
          </section>
        </>
      ) : null}
    </main>
  );
}
