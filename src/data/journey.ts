import raw from "../../content/journey.json";
import { validateJourney } from "@/lib/content/validate";
import { normalizeJourney } from "@/lib/content/normalize";

export const journeyEntries = validateJourney(normalizeJourney(raw), "content/journey.json").entries;
