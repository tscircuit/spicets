import { expect, test } from "bun:test"
import { parseSpiceNetlist } from "lib"

test("renameNode invalidates originalSource for root elements so default getString reflects renamed nodes", () => {
  const netlist = parseSpiceNetlist(
    "RC Filter\nV1   in   0   DC 5 ; keep spacing\nR1 in out 10k\nC1 out 0 1u\n.end\n",
  )

  netlist.renameNode("out", "vout")

  const serialized = netlist.getString()
  expect(serialized).toContain("V1   in   0   DC 5 ; keep spacing")
  expect(serialized).toContain("R1 in vout 10k")
  expect(serialized).toContain("C1 vout 0 1u")
  expect(serialized).not.toContain("R1 in out 10k")
  expect(serialized).not.toContain("C1 out 0 1u")
})

test("renameNode updates all matching nodes including multi-node controlled sources in default getString", () => {
  const netlist = parseSpiceNetlist(
    "Amp\nE1 out 0 in ref 10\nR1 ref ref 1k\n.end\n",
  )

  netlist.renameNode("ref", "gnd_ref")

  const serialized = netlist.getString()
  expect(serialized).toContain("E1 out 0 in gnd_ref 10")
  expect(serialized).toContain("R1 gnd_ref gnd_ref 1k")
})

test("renameNode clears cached originalSource on subcircuit element cards", () => {
  const netlist = parseSpiceNetlist(
    "Sub\n.subckt buf a b\nR1 a mid 1k\nR2 mid b 2k\n.ends\n.end\n",
  )

  netlist.renameNode("mid", "tap")

  const subcktCards = netlist.subckts[0]?.cards ?? []
  expect(subcktCards).toHaveLength(2)
  expect(subcktCards[0]?.originalSource).toBeUndefined()
  expect(subcktCards[1]?.originalSource).toBeUndefined()
  expect(subcktCards[0]?.toSource()).toBe("R1 a tap 1k")
  expect(subcktCards[1]?.toSource()).toBe("R2 tap b 2k")

  const pretty = netlist.getString({ format: "pretty" })
  expect(pretty).toContain("R1 a tap 1k")
  expect(pretty).toContain("R2 tap b 2k")
})

test("renameNode preserves originalSource when no node matches or from equals to", () => {
  const netlist = parseSpiceNetlist(
    "Noop\nR1   in   out   10k ; inline comment\n.end\n",
  )

  netlist.renameNode("in", "in")
  netlist.renameNode("missing", "other")

  expect(netlist.getString()).toContain("R1   in   out   10k ; inline comment")
})
