import { sftpTransfer } from "../lib/ssh-client.js";
import { get } from "../lib/state.js";

export const name = "pull";
export const description =
  "从远程主机下载文件到本地（SFTP，二进制安全）。remotePath 是远程源路径，localPath 是本机目标路径。";
export const parameters = {
  type: "object",
  properties: {
    remotePath: { type: "string", description: "远程源文件路径" },
    localPath: { type: "string", description: "本机目标路径" },
    alias: { type: "string", description: "目标主机别名" },
    timeout: { type: "number", description: "超时毫秒，默认 180000" },
  },
  required: ["remotePath", "localPath"],
};
export const sessionPermission = { kind: "external_side_effect" };

export async function execute(input) {
  const conn = get(input.alias);
  if (!conn) throw new Error("未连接任何 SSH 主机。");
  await sftpTransfer(conn, {
    local: input.localPath,
    remote: input.remotePath,
    direction: "download",
    timeout: input.timeout,
  });
  return { content: [{ type: "text", text: `已下载 ${conn.alias}:${input.remotePath} -> ${input.localPath}` }] };
}
