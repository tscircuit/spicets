import { expect, test } from "bun:test"
import { parseSpiceCard, parseSpiceNetlist, SubcktInstance } from "lib"

test("parses subcircuit instance nodes, subckt name, and inline or PARAMS: assignments", () => {
  const direct = parseSpiceCard(
    "X1 vin vout 0 divider rtop=20k rbot={base * 2}",
  )
  expect(direct).toBeInstanceOf(SubcktInstance)
  const directInstance = direct as SubcktInstance
  expect(directInstance.name).toBe("X1")
  expect(directInstance.nodes.map((node) => node.getString())).toEqual([
    "vin",
    "vout",
    "0",
  ])
  expect(directInstance.subckt).toBe("divider")
  expect(directInstance.params.get("rtop")?.getString()).toBe("20k")
  expect(directInstance.params.get("rbot")?.getString()).toBe("{base * 2}")
  expect(directInstance.toSource({ format: "pretty" })).toBe(
    "X1 vin vout 0 divider rtop=20k rbot={base * 2}",
  )

  const keywordForm = parseSpiceCard(
    "X2 in out 0 amp PARAMS: gain=10 offset=0.5",
  ) as SubcktInstance
  expect(keywordForm.nodes.map((node) => node.getString())).toEqual([
    "in",
    "out",
    "0",
  ])
  expect(keywordForm.subckt).toBe("amp")
  expect(keywordForm.params.get("gain")?.getString()).toBe("10")
  expect(keywordForm.params.get("offset")?.getString()).toBe("0.5")

  const netlist = parseSpiceNetlist(
    [
      "divider demo",
      ".subckt divider vin vout 0 params: rtop=10k rbot=10k",
      "Rtop vin vout {rtop}",
      "Rbot vout 0 {rbot}",
      ".ends divider",
      "X1 net_in net_out 0 divider rtop=20k",
      ".end",
    ].join("\n"),
  )
  netlist.renameNode("net_in", "source_in")
  expect(netlist.getString({ format: "pretty" })).toContain(
    "X1 source_in net_out 0 divider rtop=20k",
  )
})
