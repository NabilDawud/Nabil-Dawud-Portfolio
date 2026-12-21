import raw from "../../content/journey.json";
import { validateJourney } from "@/lib/content/validate";

export const journeyEntries = validateJourney(raw, "content/journey.json").entries;
