import { handleApprovalGet, handleApprovalPost } from "@/lib/cv-approval/handler";

/** Seconds. Must stay below SENDING_SECONDS in `lib/cv-approval/store.ts`. */
export const maxDuration = 60;

export async function GET(req: Request): Promise<Response> {
  return handleApprovalGet(req);
}

export async function POST(req: Request): Promise<Response> {
  return handleApprovalPost(req);
}
