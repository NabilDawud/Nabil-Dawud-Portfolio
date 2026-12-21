import { isGitHubStorage } from "../../../keystatic.config";

/**
 * The dashboard runs in local mode during development and in GitHub mode
 * once the GitHub App is configured. A production deploy without the GitHub
 * App must not expose local mode (it would write to the server's disk), so
 * the dashboard is turned off there.
 */
export function isDashboardEnabled(env: { NODE_ENV?: string } = process.env): boolean {
  return env.NODE_ENV !== "production" || isGitHubStorage;
}
