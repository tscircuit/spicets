import { expect, test } from "bun:test"
import { parseSpiceCard, Vccs } from "lib"

for (const source of [
  "E1 out 0 in 0 {gain * 2}",
  "G1 out 0 in 0 {gm * (1 + trim)}",
  "F1 out 0 VSENSE 'gain + 2'",
  "H1 out 0 VSENSE {if(enable, {r * 2}, 1)}",
  "E1 out 0 in 0 -5",
]) {
  test(`controlled-source value survives pretty serialization: ${source}`, () => {
    const parsed = parseSpiceCard(source)
    expect(parsed.toSource()).toBe(source)
    expect(parsed.toSource({ format: "pretty" })).toBe(source)
  })
}

test("a continued gain stops at the closing brace before the multiplier", () => {
  const source = "G1 out 0 in 0 {gm *\n+ scale} m=2 ; note"
  const card = parseSpiceCard(source)
  if (!(card instanceof Vccs)) throw new Error("Expected a VCCS")
  expect(card.transconductance.getString().replace(/\s+/g, " ")).toBe(
    "{gm * scale}",
  )
  expect(card.toSource()).toBe(source)
})
