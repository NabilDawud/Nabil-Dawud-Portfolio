import raw from "../../content/certifications.json";
import { validateCertifications } from "@/lib/content/validate";

export const certifications = validateCertifications(
  raw,
  "content/certifications.json"
).items;
