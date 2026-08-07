import { writeFile } from "../lib/ssh-client.js";
import { get } from "../lib/state.js";

export const name = "write";
export const description =
  "写入远程文件（UTF-8 文本，自动覆盖已存在文件）。等效于远程 write。用于修改远程配置、部署脚本等。";
export const parameters = {
  type: "object",
  properties: {
    path: { type: "string", description: "远程文件路径" },
    content: { type: "string", description: "文件内容" },
    alias: { type: "string", description: "目标主机别名" },
  },
  required: ["path", "content"],
};
export const sessionPermission = { kind: "external_side_effect" };

export async function execute(input) {
  const conn = get(input.alias);
  if (!conn) throw new Error("未连接任何 SSH 主机。");
  await writeFile(conn, input.path, input.content);
  return { content: [{ type: "text", text: `已写入 ${input.path}（${Buffer.byteLength(input.content, "utf8")} bytes）` }] };
}
