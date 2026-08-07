import { listDir } from "../lib/ssh-client.js";
import { get } from "../lib/state.js";

export const name = "list";
export const description =
  "列出远程目录内容。Windows 返回 JSON 数组（PSIsContainer/Length/LastWriteTime/Name）；Linux/macOS 返回 ls -la 文本。等效于远程 ls。";
export const parameters = {
  type: "object",
  properties: {
    path: { type: "string", description: "远程路径；省略用主机默认目录" },
    alias: { type: "string", description: "目标主机别名" },
  },
};
export const sessionPermission = { readOnly: true };

export async function execute(input) {
  const conn = get(input.alias);
  if (!conn) throw new Error("未连接任何 SSH 主机。");
  const p = input.path || conn.remoteDir || ".";
  const out = await listDir(conn, p);
  return { content: [{ type: "text", text: out }] };
}
