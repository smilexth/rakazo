import { describe, expect, it } from "vitest";
import {
  backgroundProcessStopArgv,
  DEFAULT_BACKGROUND_PROCESS_MAX_AGE_MS,
  selectExpiredBackgroundProcesses,
} from "./background-process-limit.js";

describe("selectExpiredBackgroundProcesses", () => {
  it("selects processes with deleted working directories or past maxAgeMs", () => {
    const expired = selectExpiredBackgroundProcesses([
      { pid: 1, elapsedMs: DEFAULT_BACKGROUND_PROCESS_MAX_AGE_MS * 10, cwdDeleted: true },
      { pid: 0, elapsedMs: DEFAULT_BACKGROUND_PROCESS_MAX_AGE_MS * 10, cwdDeleted: false },
      { pid: 101, elapsedMs: 60_000, cwdDeleted: false },
      { pid: 102, elapsedMs: 60_000, cwdDeleted: true },
      { pid: 103, elapsedMs: DEFAULT_BACKGROUND_PROCESS_MAX_AGE_MS + 1, cwdDeleted: false },
      { pid: 104, elapsedMs: DEFAULT_BACKGROUND_PROCESS_MAX_AGE_MS, cwdDeleted: false },
    ]);

    expect(expired).toEqual([
      { pid: 102, elapsedMs: 60_000, cwdDeleted: true, reason: "cwd_deleted" },
      {
        pid: 103,
        elapsedMs: DEFAULT_BACKGROUND_PROCESS_MAX_AGE_MS + 1,
        cwdDeleted: false,
        reason: "max_age_exceeded",
      },
    ]);
  });
});

describe("backgroundProcessStopArgv", () => {
  it("builds a deduplicated numeric-only kill argv and rejects unsafe PIDs", () => {
    expect(backgroundProcessStopArgv([0, 1, -5, Number.NaN])).toBeNull();
    expect(backgroundProcessStopArgv([102, 103, 102, 1])).toEqual(["kill", "-TERM", "102", "103"]);
    expect(backgroundProcessStopArgv([200], "KILL")).toEqual(["kill", "-KILL", "200"]);
  });
});
