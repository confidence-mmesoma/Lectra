import { describe, it, expect } from "vitest";
import { haversine, decideLocation } from "./haversine";
describe("haversine", () => {
  it("is zero for identical points", () => expect(haversine(6.5, 3.3, 6.5, 3.3)).toBe(0));
  it("≈111.2 km per degree of latitude", () => expect(haversine(0, 0, 1, 0)).toBeGreaterThan(111000));
});
describe("decideLocation", () => {
  it("accepts inside radius", () => expect(decideLocation(10, 10, 50, 50)).toBe("ACCEPT"));
  it("rejects far away", () => expect(decideLocation(200, 10, 50, 50)).toBe("REJECT"));
  it("ambiguous at the edge", () => expect(decideLocation(45, 20, 50, 50)).toBe("AMBIGUOUS"));
  it("poor accuracy", () => expect(decideLocation(5, 90, 50, 50)).toBe("POOR_ACCURACY"));
});
