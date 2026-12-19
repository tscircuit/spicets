import { describe, expect, test } from "bun:test"
import {
  Ac,
  Model,
  Param,
  RawCard,
  UnknownDotCommand,
  parseSpiceCard,
  parseSpiceCards,
  parseSpiceNetlist,
} from "lib"

describe("ParamList mutation invalidation, .params alias, .ac points, and SpiceCard dispatch", () => {
  test("mutating Model.params and Param.values invalidates cached originalSource for toSource()", () => {
    const netlist = parseSpiceNetlist(
      "Mutation test\n.param RVAL=1k TEMP=25\n.model Q1 NPN (BF=100 IS=1e-14)\n.end\n",
    )
    const param = netlist.cards.find((card) => card instanceof Param)
    const model = netlist.cards.find((card) => card instanceof Model)
    expect(param).toBeInstanceOf(Param)
    expect(model).toBeInstanceOf(Model)

    param!.values.set("RVAL", "2.2k")
    param!.values.delete("TEMP")
    model!.params.set("BF", 250)
    model!.params.delete("IS")

    const output = netlist.toSource()
    expect(output).toContain(".param RVAL=2.2k")
    expect(output).not.toContain("TEMP=25")
    expect(output).toContain(".model Q1 NPN (BF=250)")
    expect(output).not.toContain("IS=1e-14")
  })

  test("parses plural .params directive as Param", () => {
    const card = parseSpiceCard(".params R=1k C=1u")
    expect(card).toBeInstanceOf(Param)
    const param = card as Param
    expect(param.values.get("R")?.getString()).toBe("1k")
    expect(param.values.get("C")?.getString()).toBe("1u")
    expect(param.toSource({ format: "pretty" })).toBe(".params R=1k C=1u")
  })

  test("preserves parameterized and suffixed .ac point counts instead of turning them into NaN", () => {
    const exprAc = parseSpiceCard(".ac dec {npts} 1 100k")
    expect(exprAc).toBeInstanceOf(Ac)
    expect(exprAc?.toSource({ format: "pretty" })).toBe(".ac dec {npts} 1 100k")

    const suffixedAc = parseSpiceCard(".ac lin 1k 10 1meg")
    expect(suffixedAc).toBeInstanceOf(Ac)
    expect(suffixedAc?.toSource({ format: "pretty" })).toBe(
      ".ac lin 1k 10 1meg",
    )

    const numericAc = parseSpiceCard(".ac dec 20 1 1meg") as Ac
    expect(numericAc.points).toBe(20)
    expect(numericAc.toSource({ format: "pretty" })).toBe(".ac dec 20 1 1meg")
  })

  test("dispatches non-directive quoted cards to RawCard rather than UnknownDotCommand", () => {
    const [quoted, unknownDirective] = parseSpiceCards(
      '"orphan quoted text"\n.custom_directive foo bar',
    )
    expect(quoted).toBeInstanceOf(RawCard)
    expect(quoted?.toSource()).toBe('"orphan quoted text"')
    expect(unknownDirective).toBeInstanceOf(UnknownDotCommand)
    expect(unknownDirective?.toSource()).toBe(".custom_directive foo bar")
  })
})
