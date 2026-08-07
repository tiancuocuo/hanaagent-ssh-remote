import { sftpTransfer } from "../lib/ssh-client.js";
import { get } from "../lib/state.js";

export const name = "push";
export const description =
  "上传本地文件到远程主机（SFTP，二进制安全）。localPath 是本机路径，remotePath 是远程目标路径。";
export const parameters = {
  type: "object",
  properties: {
    localPath: { type: "string", description: "本机源文件路径" },
    remotePath: { type: "string", description: "远程目标路径" },
    alias: { type: "string", description: "目标主机别名" },
    timeout: { type: "number", description: "超时毫秒，默认 180000" },
  },
  required: ["localPath", "remotePath"],
};
export const sessionPermission = { kind: "external_side_effect" };

export async function execute(input) {
  const conn = get(input.alias);
  if (!conn) throw new Error("未连接任何 SSH 主机。");
  await sftpTransfer(conn, {
    local: input.localPath,
    remote: input.remotePath,
    direction: "upload",
    timeout: input.timeout,
  });
  return { content: [{ type: "text", text: `已上传 ${input.localPath} -> ${conn.alias}:${input.remotePath}` }] };
}
