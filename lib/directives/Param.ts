import {
  DotCommand,
  type SpiceNodeInit,
  type SpiceSerializeOptions,
} from "../ast"
import type { SpiceLogicalCard } from "../tokens"
import { SpiceTokenCard } from "../tokens/fromTokens"
import { ParamList, type ParamsInput } from "../values"

export class Param extends DotCommand {
  static spiceTokenKeys = [".param", ".params"]
  readonly type = "param" as const
  command: string
  values: ParamList

  constructor(
    values: ParamsInput,
    init: SpiceNodeInit & { command?: string } = {},
  ) {
    super(init)
    this.command = init.command ?? ".param"
    this.values = new ParamList(values, () => {
      this.originalSource = undefined
    })
  }

  static fromSpiceTokens(card: SpiceLogicalCard): Param {
    const tokens = SpiceTokenCard.from(card)
    const rawCommand = tokens.headRaw().toLowerCase()
    return new Param(tokens.paramsAfter(0), {
      command: rawCommand === ".params" ? ".params" : ".param",
      originalSource: tokens.originalSource,
    })
  }

  getChildren(): [] {
    return []
  }

  toSource(options?: SpiceSerializeOptions): string {
    if (options?.format !== "pretty" && this.originalSource !== undefined)
      return this.originalSource
    return `${this.command} ${this.values.getString(options)}`.trimEnd()
  }
}
DotCommand.register(Param)
