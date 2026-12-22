import raw from "../../content/profile.json";
import { validateProfile } from "@/lib/content/validate";
import { normalizeProfile } from "@/lib/content/normalize";

export const profile = validateProfile(normalizeProfile(raw), "content/profile.json");
