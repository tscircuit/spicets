import type { SpiceNodeInit, SpiceSerializeOptions } from "../ast"
import type { SpiceLogicalCard } from "../tokens"
import { SpiceTokenCard } from "../tokens/fromTokens"
import type { NodeRefInput, ParamsInput } from "../values"
import { ElementCard } from "./ElementCard"

export class SubcktInstance extends ElementCard {
  static spiceTokenKeys = ["X"]
  readonly type = "subckt_instance" as const
  subckt: string

  constructor(
    init: SpiceNodeInit & {
      name: string
      nodes: NodeRefInput[]
      subckt: string
      params?: ParamsInput
    },
  ) {
    super(init)
    this.subckt = init.subckt
  }

  static fromSpiceTokens(card: SpiceLogicalCard): SubcktInstance {
    const tokens = SpiceTokenCard.from(card)
    const allArgs = tokens.args()
    let positionalArgs = allArgs
    let entries: Array<[string, string]> | undefined
    if (tokens.hasKeyword("params:")) {
      positionalArgs = tokens.argsBeforeKeyword("params:")
      entries = tokens.paramsAfterKeyword("params:")
    } else {
      for (let index = 0; index < allArgs.length; index += 1) {
        const nextToken = tokens.tokens[index + 2]
        if (
          nextToken?.type === "operator" &&
          nextToken.raw === "=" &&
          tokens.tokens[index + 3] !== undefined
        ) {
          const splitIndex =
            index > 0 && tokens.tokens[index]?.raw === "(" ? index - 1 : index
          positionalArgs = allArgs.slice(0, splitIndex)
          entries = tokens.paramsAfter(splitIndex)
          break
        }
      }
    }
    return new SubcktInstance({
      name: tokens.head(),
      nodes: positionalArgs.slice(0, -1),
      subckt: positionalArgs.at(-1) ?? "",
      params: entries,
      originalSource: tokens.originalSource,
    })
  }

  toSource(options?: SpiceSerializeOptions): string {
    return this.formatParts(
      [this.name, ...this.nodes.map((node) => node.getString()), this.subckt],
      options,
    )
  }
}
ElementCard.register(SubcktInstance)
