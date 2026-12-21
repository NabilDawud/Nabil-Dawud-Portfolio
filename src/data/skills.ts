import raw from "../../content/skills.json";
import { validateSkills } from "@/lib/content/validate";

// Project references are cross-checked in tests/content/migration.contract.test.ts,
// where the server-only project list is available.
const skills = validateSkills(raw, null, "content/skills.json");

export const skillGroups = skills.groups;
export const aiWorkflowTools = skills.aiWorkflowTools;
