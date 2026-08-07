import { removePath } from "../lib/ssh-client.js";
import { get } from "../lib/state.js";

export const name = "remove";
export const description =
  "删除远程文件或目录（Windows 用 Remove-Item，Linux/macOS 用 rm）。等效于远程 delete。破坏性操作，删除前应向用户确认。";
export const parameters = {
  type: "object",
  properties: {
    path: { type: "string", description: "远程路径" },
    recursive: { type: "boolean", description: "目录时需为 true，递归删除" },
    alias: { type: "string", description: "目标主机别名" },
  },
  required: ["path"],
};
export const sessionPermission = { kind: "external_side_effect" };

export async function execute(input) {
  const conn = get(input.alias);
  if (!conn) throw new Error("未连接任何 SSH 主机。");
  await removePath(conn, input.path, { recursive: !!input.recursive });
  return { content: [{ type: "text", text: `已删除 ${input.path}` }] };
}
