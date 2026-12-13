import { describe, expect, it } from "vitest";
import { gradeLevel } from "@/lib/tone";

describe("grade colours", () => {
  it("red for insufficient grades (below 6)", () => { expect(gradeLevel(5.99)).toBe("bad"); expect(gradeLevel(4)).toBe("bad"); });
  it("orange for grades close to insufficient (6 to under 6,5)", () => { expect(gradeLevel(6)).toBe("near"); expect(gradeLevel(6.25)).toBe("near"); });
  it("green for positive grades (6,5 and above)", () => { expect(gradeLevel(6.5)).toBe("good"); expect(gradeLevel(10)).toBe("good"); });
});
