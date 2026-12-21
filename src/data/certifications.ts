import raw from "../../content/certifications.json";
import { validateCertifications } from "@/lib/content/validate";
import { normalizeCertifications } from "@/lib/content/normalize";

export const certifications = validateCertifications(
  normalizeCertifications(raw),
  "content/certifications.json"
).items;
