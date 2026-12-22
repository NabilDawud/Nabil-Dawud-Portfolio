import { handleApprovalGet, handleApprovalPost } from "@/lib/cv-approval/handler";

export async function GET(req: Request): Promise<Response> {
  return handleApprovalGet(req);
}

export async function POST(req: Request): Promise<Response> {
  return handleApprovalPost(req);
}
