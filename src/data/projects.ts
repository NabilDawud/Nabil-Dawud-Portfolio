/**
 * SERVER-ONLY: reads content/projects/*.json with Node fs.
 * Never import this from a client component (or from the `@/data` barrel);
 * pass projects down as props from a server page instead.
 */
import { getAllProjects } from "@/lib/content/projects";

export const projects = getAllProjects();
