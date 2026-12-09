# 14 — Company accounts, workspaces, and version tracking

This phase adds a signed-in company dashboard and lets a workspace track a choice
from the existing component catalog.

## Using the feature

1. Sign in with GitHub and choose **Companies** from **My components**.
2. Create a company. The person who creates it becomes its owner.
3. An owner or admin can invite a coworker by GitHub username after the coworker
   has signed in to the portal at least once. The coworker accepts from the
   Companies page. Invitations expire after seven days. Accepted invitations
   grant the Developer role.
4. An owner or admin creates a workspace. Its name must be unique within the
   company. Company members can view its workspaces and tracked versions.
5. From a component page, select a workspace and an available version under
   **Track in workspace**. The workspace shows the pinned version, its SHA-256
   checksum, and a download link when the package is available.

A workspace tracks one version per component. A second attempt reports the
existing selection and preserves it. Tracking a version records the choice in
the portal. Teams still download and set up the component themselves. Existing
catalog components retain their individual owners. This phase provides company
switching, invitations, workspace creation, and initial version selection.
Repository integration, changes to member roles, workspace rename and archive,
upgrades, and rollback are future work.

## Code and access rules

| Entry point                                                                                                                     | Behavior                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| [Dashboard](../src/app/dashboard/page.tsx)                                                                                      | Links to the Companies page from My components.                                               |
| [Companies page](../src/app/dashboard/companies/page.tsx)                                                                       | Shows the user's companies, invitations, workspaces, and pinned versions.                     |
| [Component page](../src/app/components/%5Bslug%5D/page.tsx)                                                                     | Shows available workspaces and component versions for a signed-in user.                       |
| [Server actions](../src/app/dashboard/companies/actions.ts)                                                                     | Require a session, validate form values, and report the outcome.                              |
| [Company service](../src/server/services/company.service.ts) and [repository](../src/server/repositories/company.repository.ts) | Scope company and workspace access by membership and handle database changes in transactions. |

Company roles are scoped to one company. The existing User, Publisher, and Admin
roles continue to control portal-wide actions. Invitations are addressed using a
GitHub username and stored against the recipient's portal user ID. Acceptance
checks the signed-in recipient, consumes the invitation, and records membership
in one transaction. Owners and admins can create invitations and workspaces.
Any member can pin a catalog version in a company workspace. The server checks
membership even when a form is submitted directly.

Downloads continue through the existing authenticated version download route.
Previously pinned versions remain visible in workspace history when the
component is suspended or removed, with the download marked unavailable.
See the [architecture](01-architecture.md#4-module-boundaries-and-the-dependency-rule),
[API contract](03-api-contract.md), and [security model](08-security-model.md).

## Database changes

The [Prisma schema](../prisma/schema.prisma) and
[company workspace migration](../prisma/migrations/20261209100000_add_company_workspaces/migration.sql)
add the following records.

| Record                 | What it stores                                                              |
| ---------------------- | --------------------------------------------------------------------------- |
| Organization           | Company name and creation time.                                             |
| OrganizationMember     | The user, company, and role.                                                |
| OrganizationInvitation | The company, invited user, and expiry.                                      |
| Workspace              | A named team or project within a company.                                   |
| ComponentInstallation  | Workspace, exact component version, checksum, installer, and creation time. |

The migration adds five tables, a role enum, foreign keys, and indexes. A
composite foreign key ties each pin to a version of the selected component.
The migration adds a unique index to the existing ComponentVersion table for
that relationship. Existing catalog rows require no backfill.
See the [data model and migration discipline](02-data-model.md#7-migration-discipline).

## Local setup and verification

After pulling schema changes or copying them into an existing installation,
regenerate Prisma Client. Otherwise TypeScript may report that models such as
organization or workspace are missing, followed by implicit-any errors in pages
that use those queries.

```powershell
npm run db:generate
npm run typecheck
npm run test:unit
```

If VS Code still shows the old types after generation, run **TypeScript: Restart
TS Server** from the command palette. Restart the dev server if it was already
running.

On a dedicated local or test database, confirm the migration target before running
the following commands. Prisma reads DIRECT_DATABASE_URL first and falls back to
DATABASE_URL. The status command reads migration history. The deploy command
applies all pending migrations.

```powershell
npx prisma migrate status
npm run db:deploy
npx prisma migrate status
```

With two test accounts, create a company and workspace, accept an invitation as
the second account, pin a version, and check the version and checksum in the
workspace. Verify that a non-member cannot open or change that workspace and
that a second pin does not replace the first. See the
[testing strategy](11-testing-strategy.md) and
[deployment runbook](10-cicd-and-deployment.md#7-deployment-runbook).
