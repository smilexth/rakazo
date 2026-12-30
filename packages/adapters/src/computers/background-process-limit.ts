/** Default maximum lifetime for unattended bot background processes (24 hours). */
export const DEFAULT_BACKGROUND_PROCESS_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export interface BackgroundProcessEntry {
  pid: number;
  elapsedMs: number;
  cwdDeleted: boolean;
}

export interface ExpiredBackgroundProcess extends BackgroundProcessEntry {
  reason: "max_age_exceeded" | "cwd_deleted";
}

/**
 * Selects background processes that should be stopped because either their
 * working directory was deleted or they exceeded the configured maximum lifetime.
 * Ignores invalid or non-positive PIDs (never targeting PID 0 or 1).
 */
export function selectExpiredBackgroundProcesses(
  processes: readonly BackgroundProcessEntry[],
  options: { maxAgeMs?: number } = {},
): ExpiredBackgroundProcess[] {
  const maxAgeMs = options.maxAgeMs ?? DEFAULT_BACKGROUND_PROCESS_MAX_AGE_MS;
  const expired: ExpiredBackgroundProcess[] = [];

  for (const proc of processes) {
    if (!Number.isSafeInteger(proc.pid) || proc.pid <= 1) continue;
    if (proc.cwdDeleted) {
      expired.push({ ...proc, reason: "cwd_deleted" });
      continue;
    }
    if (Number.isFinite(proc.elapsedMs) && proc.elapsedMs > maxAgeMs) {
      expired.push({ ...proc, reason: "max_age_exceeded" });
    }
  }
  return expired;
}

/**
 * Builds an argv array to terminate validated numeric PIDs (> 1) cleanly.
 * Returns `null` when no valid PIDs are supplied.
 */
export function backgroundProcessStopArgv(
  pids: readonly number[],
  signal: "TERM" | "KILL" = "TERM",
): string[] | null {
  const valid = [...new Set(pids.filter((pid) => Number.isSafeInteger(pid) && pid > 1))];
  if (valid.length === 0) return null;
  return ["kill", `-${signal}`, ...valid.map(String)];
}
