import { handleKeepAlive } from "@/lib/keep-alive";

export function GET(req: Request): Promise<Response> {
  return handleKeepAlive(req);
}
