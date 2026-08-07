import { readFile } from "../lib/ssh-client.js";
import { get } from "../lib/state.js";

export const name = "read";
export const description =
  "读取远程文件内容。默认按 UTF-8 文本返回；二进制文件设置 binary=true 时返回 base64。等效于远程 read。";
export const parameters = {
  type: "object",
  properties: {
    path: { type: "string", description: "远程文件路径" },
    alias: { type: "string", description: "目标主机别名" },
    binary: { type: "boolean", description: "二进制模式（返回 base64），默认 false" },
  },
  required: ["path"],
};
export const sessionPermission = { readOnly: true };

export async function execute(input) {
  const conn = get(input.alias);
  if (!conn) throw new Error("未连接任何 SSH 主机。");
  const buf = await readFile(conn, input.path);
  if (input.binary) {
    return {
      content: [{ type: "text", text: `[base64, ${buf.length} bytes]\n${buf.toString("base64")}` }],
    };
  }
  let text = buf.toString("utf8");
  if (text.includes("\uFFFD") && !text.includes("\n")) {
    return {
      content: [
        {
          type: "text",
          text: `[检测到非 UTF-8 内容，已改按 base64 返回，共 ${buf.length} bytes]\n${buf.toString("base64")}`,
        },
      ],
    };
  }
  return { content: [{ type: "text", text: text }] };
}
