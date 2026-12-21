import { makeRouteHandler } from "@keystatic/next/route-handler";
import config from "../../../../../keystatic.config";
import { isDashboardEnabled } from "@/lib/content/dashboard";

const handlers = makeRouteHandler({ config });

const notFound = () => new Response("Not Found", { status: 404 });

export async function GET(request: Request) {
  return isDashboardEnabled() ? handlers.GET(request) : notFound();
}

export async function POST(request: Request) {
  return isDashboardEnabled() ? handlers.POST(request) : notFound();
}
