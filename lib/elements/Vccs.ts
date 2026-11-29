import type { SpiceNodeInit, SpiceSerializeOptions } from "../ast"
import type { SpiceLogicalCard } from "../tokens"
import { SpiceTokenCard } from "../tokens/fromTokens"
import {
  SpiceValue,
  type NodeRefInput,
  type SpiceValueInput,
  normalizeValue,
} from "../values"
import { ElementCard } from "./ElementCard"
import { isPspiceAbmForm, parsePspiceAbmCurrentSource } from "./PspiceAbmSource"

export class Vccs extends ElementCard {
  static spiceTokenKeys = ["G"]
  readonly type = "vccs" as const
  transconductance: SpiceValue
  multiplier?: SpiceValue

  constructor(
    init: SpiceNodeInit & {
      name: string
      output: [NodeRefInput, NodeRefInput]
      control: [NodeRefInput, NodeRefInput]
      transconductance: SpiceValueInput
      multiplier?: SpiceValueInput
    },
  ) {
    super({ ...init, nodes: [...init.output, ...init.control] })
    this.transconductance = normalizeValue(init.transconductance)
    if (init.multiplier !== undefined)
      this.multiplier = normalizeValue(init.multiplier)
  }

  static fromSpiceTokens(card: SpiceLogicalCard): Vccs {
    const tokens = SpiceTokenCard.from(card)
    if (isPspiceAbmForm(tokens.arg(2))) {
      return parsePspiceAbmCurrentSource(card) as unknown as Vccs
    }
    return new Vccs({
      name: tokens.head(),
      output: [tokens.arg(0) ?? "", tokens.arg(1) ?? ""],
      control: [tokens.arg(2) ?? "", tokens.arg(3) ?? ""],
      transconductance: tokens.arg(4) ?? "",
      multiplier: tokens.paramAfter(5, "m"),
      originalSource: tokens.originalSource,
    })
  }

  toSource(options?: SpiceSerializeOptions): string {
    return this.formatParts(
      [
        this.name,
        ...this.nodes.map((node) => node.getString()),
        this.transconductance.getString(),
        ...(this.multiplier === undefined
          ? []
          : [`m=${this.multiplier.getString()}`]),
      ],
      options,
    )
  }
}
ElementCard.register(Vccs)
