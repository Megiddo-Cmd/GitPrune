import { describe, expect, it } from "vitest";
import { cleanupReason, demoRepositories, inactivityDays, isCleanupCandidate, type Repository } from "./repositories";

describe("cleanup recommendations", () => {
  it("never recommends protected or archived repositories", () => {
    expect(isCleanupCandidate(demoRepositories.find(r => r.name === "portfolio-2024")!, 90)).toBe(false);
    expect(isCleanupCandidate(demoRepositories.find(r => r.name === "legacy-auth")!, 90)).toBe(false);
  });

  it("requires the inactivity threshold and excludes recently pushed repositories", () => {
    const old = demoRepositories.find(r => r.name === "weather-widget")!;
    const recent = demoRepositories.find(r => r.name === "starter-kit")!;
    expect(inactivityDays(old)).toBeGreaterThanOrEqual(90);
    expect(isCleanupCandidate(old, 90)).toBe(true);
    expect(isCleanupCandidate(recent, 90)).toBe(false);
  });

  it("explains recommendation signals without claiming automated cleanup", () => {
    const old = demoRepositories.find(r => r.name === "weather-widget")!;
    expect(cleanupReason(old, 90)).toContain("push 없음");
    expect(cleanupReason(old, 90)).toContain("별 없음");
  });

  it("uses last update as a fallback for repositories with no push date", () => {
    const noPush: Repository = { ...demoRepositories[0], id: 1000, pushedAt: null, updatedAt: new Date(Date.now() - 180 * 86400000).toISOString(), protected: false };
    expect(inactivityDays(noPush)).toBeGreaterThanOrEqual(180);
    expect(isCleanupCandidate(noPush, 180)).toBe(true);
  });
});
