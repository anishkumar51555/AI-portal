"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAuth } from "@/server/auth/guards";
import {
  acceptInvitation,
  adoptVersion,
  createCompany,
  createWorkspace,
  inviteToCompany,
} from "@/server/services/company.service";

const name = z.string().trim().min(1).max(80);
const id = z.string().min(1).max(100);
const login = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9](?:[a-z0-9-]{0,38})$/);

function done(status: string, company?: string): never {
  const query = new URLSearchParams({ status });
  if (company) query.set("company", company);
  redirect(`/dashboard/companies?${query}`);
}

export async function createCompanyAction(form: FormData) {
  const user = await requireAuth();
  const value = name.safeParse(form.get("name"));
  if (!value.success) done("invalid");
  const company = await createCompany(user.id, value.data);
  done("company", company.id);
}

export async function inviteAction(form: FormData) {
  const user = await requireAuth();
  const value = login.safeParse(form.get("githubLogin"));
  const organization = id.safeParse(form.get("organizationId"));
  if (!value.success || !organization.success) done("invalid");
  done(
    (await inviteToCompany(user.id, organization.data, value.data))
      ? "invited"
      : "inviteUnavailable",
    organization.data,
  );
}

export async function acceptAction(form: FormData) {
  const user = await requireAuth();
  const organization = id.safeParse(form.get("organizationId"));
  if (!organization.success) done("invalid");
  done(
    (await acceptInvitation(user.id, organization.data)) ? "joined" : "unavailable",
    organization.data,
  );
}

export async function createWorkspaceAction(form: FormData) {
  const user = await requireAuth();
  const value = name.safeParse(form.get("name"));
  const organization = id.safeParse(form.get("organizationId"));
  if (!value.success || !organization.success) done("invalid");
  done(
    (await createWorkspace(user.id, organization.data, value.data))
      ? "workspace"
      : "workspaceUnavailable",
    organization.data,
  );
}

export async function adoptAction(form: FormData) {
  const user = await requireAuth();
  const workspace = id.safeParse(form.get("workspaceId"));
  const slug = id.safeParse(form.get("slug"));
  const version = id.safeParse(form.get("version"));
  if (!workspace.success || !slug.success || !version.success) done("invalid");
  const result = await adoptVersion(user.id, workspace.data, slug.data, version.data);
  done(result.status, result.organizationId);
}
