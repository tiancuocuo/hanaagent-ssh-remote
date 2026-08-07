import { list, remove, getActiveAlias, clear } from "../lib/state.js";

export const name = "disconnect";
export const description = "断开 SSH 连接：断开指定别名的主机，或全部断开。断开后回到本机操作模式。";
export const parameters = {
  type: "object",
  properties: {
    alias: { type: "string", description: "要断开的主机别名；省略则断开全部" },
  },
};
export const sessionPermission = { kind: "external_side_effect" };

export async function execute(input) {
  const alias = input && input.alias;
  if (alias) {
    if (!list().some((c) => c.alias === alias)) throw new Error(`没有名为 ${alias} 的连接`);
    remove(alias);
    return { content: [{ type: "text", text: `已断开 ${alias}` }] };
  }
  const n = list().length;
  clear();
  return { content: [{ type: "text", text: n ? `已断开全部 ${n} 个连接` : "当前没有连接" }] };
}
