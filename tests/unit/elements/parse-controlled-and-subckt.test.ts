import { expect, test } from "bun:test"
import { Cccs, Ccvs, SubcktInstance, Vccs, Vcvs, parseSpiceCard } from "lib"

test("parses controlled sources and subckt instances into specific classes", () => {
  expect(parseSpiceCard("E1 out 0 in 0 10")).toBeInstanceOf(Vcvs)
  expect(parseSpiceCard("G1 out 0 in 0 1m")).toBeInstanceOf(Vccs)
  expect(parseSpiceCard("H1 out 0 VSENSE 10")).toBeInstanceOf(Ccvs)
  expect(parseSpiceCard("F1 out 0 VSENSE 2")).toBeInstanceOf(Cccs)
  expect(parseSpiceCard("X1 in out 0 divider")).toBeInstanceOf(SubcktInstance)
})

test("preserves linear current-source multipliers when pretty-printing", () => {
  const fSource = "F1 out 0 VSENSE 5 M = 2"
  const gSource = "G1 out 0 in 0 1m m={copies + 1}"
  const f = parseSpiceCard(fSource) as Cccs
  const g = parseSpiceCard(gSource) as Vccs
  expect(f.multiplier?.getString()).toBe("2")
  expect(g.multiplier?.getString()).toBe("{copies + 1}")
  expect(f.toSource()).toBe(fSource)
  expect(g.toSource()).toBe(gSource)
  expect(f.toSource({ format: "pretty" })).toBe("F1 out 0 VSENSE 5 m=2")
  expect(g.toSource({ format: "pretty" })).toBe(gSource)
})

test("does not take a multiplier from another positional field", () => {
  const f = parseSpiceCard("F1 out 0 m 5") as Cccs
  const g = parseSpiceCard("G1 out 0 m 0 1m") as Vccs
  expect(f.multiplier).toBeUndefined()
  expect(g.multiplier).toBeUndefined()
  expect(f.toSource({ format: "pretty" })).toBe("F1 out 0 m 5")
  expect(g.toSource({ format: "pretty" })).toBe("G1 out 0 m 0 1m")
})
