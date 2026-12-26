import { describe, expect, it } from "vitest";
import { displaySchoolName } from "./school-name";

describe("displaySchoolName（062）", () => {
  it("「旭ケ丘」「緑ケ丘」を「ヶ」にそろえ、ほかの学校の名前は変えない", () => {
    expect(displaySchoolName("旭ケ丘中学校")).toBe("旭ヶ丘中学校");
    expect(displaySchoolName("旭ヶ丘中学校")).toBe("旭ヶ丘中学校");
    expect(displaySchoolName("緑ケ丘中学校")).toBe("緑ヶ丘中学校");
    expect(displaySchoolName("上郷小学校")).toBe("上郷小学校");
  });
});
