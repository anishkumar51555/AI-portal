import Link from "next/link";
import { getSessionUser } from "@/server/auth/guards";
import { signOutAction } from "@/server/auth/actions";
import { buttonVariants } from "@/components/ui/button";
/**
 * Site header — part of the app shell.
 *
 * It lives under src/app/_components/ rather than src/components/ on purpose:
 * it reads the session, and the dependency rule forbids src/components/ from
 * importing src/server/ (docs/01 section 4, enforced by eslint). Anything in
 * src/components/ takes its data as props; anything that FETCHES lives here.
 * The `_` prefix keeps Next from treating this folder as a route.
 *
 * Being a Server Component, it reads the session directly — no useEffect, no
 * /api/me round trip, no signed-out flicker on first paint.
 */
export async function SiteHeader() {
  const user = await getSessionUser();

  return (
    <header className="border-border/60 bg-background/80 sticky top-0 z-40 border-b backdrop-blur">
      <div className="mx-auto flex min-h-14 max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-6 py-2">
        <Link href="/" className="font-semibold tracking-tight">
          AI Component Portal
        </Link>

        <nav
          aria-label="Main"
          className="text-muted-foreground hidden gap-5 text-sm sm:flex"
        >
          <Link href="/catalog" className="hover:text-foreground transition-colors">
            Catalog
          </Link>
          <Link href="/templates" className="hover:text-foreground transition-colors">
            Templates
          </Link>
        </nav>

        {user ? (
          <nav
            aria-label="Account"
            className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-2 text-sm"
          >
            <Link href="/dashboard" className="hover:underline">
              My components
            </Link>
            <Link href="/dashboard/companies" className="hover:underline">
              Companies
            </Link>
            <details className="relative">
              <summary className="hover:bg-muted cursor-pointer rounded-md px-2 py-1">
                Account
              </summary>
              <div className="bg-popover border-border absolute right-0 z-50 mt-2 grid w-48 gap-2 rounded-md border p-3 shadow-md">
                <span className="text-muted-foreground truncate text-xs">
                  {user.githubLogin ?? user.name ?? "Signed in"}
                </span>
                <Link href="/publish" className="hover:underline">
                  Publish
                </Link>
                {user.role === "ADMIN" ? (
                  <Link href="/admin" className="hover:underline">
                    Admin
                  </Link>
                ) : null}
                <form action={signOutAction}>
                  <button type="submit" className="cursor-pointer hover:underline">
                    Sign out
                  </button>
                </form>
              </div>
            </details>
          </nav>
        ) : (
          <div className="ml-auto">
            <SignInLink />
          </div>
        )}
      </div>
    </header>
  );
}

function SignInLink() {
  return (
    <Link
      href={{ pathname: "/login", query: { callbackUrl: "/dashboard" } }}
      className={buttonVariants({ size: "sm" })}
    >
      Sign in
    </Link>
  );
}
