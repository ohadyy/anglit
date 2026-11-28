import { readFile } from "node:fs/promises";
import path from "node:path";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { isStaffPhone } from "@/lib/access";
import { PRIVATE_PAGES } from "@/lib/privatePages";

// A private student's page: sign in first, and anyone who isn't that student (or staff) gets a plain 404.
// /p/sheet.css and /p/sheet.js stay in /public: they hold no content, and public files win over this route.
export async function GET(req: NextRequest, ctx: RouteContext<"/p/[name]">) {
  const { name } = await ctx.params;
  const allowed = Object.hasOwn(PRIVATE_PAGES, name) ? PRIVATE_PAGES[name] : null;
  if (!allowed) return new Response("Not found", { status: 404 });

  const session = await auth.api.getSession({ headers: req.headers });
  if (!session) return Response.redirect(new URL(`/sign-in?next=${encodeURIComponent(`/p/${name}`)}`, req.url), 307);
  if (!allowed.includes(session.user.id) && !isStaffPhone(session.user.phone)) return new Response("Not found", { status: 404 });

  const html = await readFile(path.join(process.cwd(), "private-pages", name), "utf8");
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
  });
}
