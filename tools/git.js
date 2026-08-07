import { exec } from "../lib/ssh-client.js";
import { get } from "../lib/state.js";

export const name = "git";
export const description =
  "在远程主机上执行 git 操作（status/pull/clone/checkout 等）。工作目录取 dir 参数，未指定则用主机默认目录。注意 clone 目标路径要写全。";
export const parameters = {
  type: "object",
  properties: {
    command: { type: "string", description: "git 子命令及参数，如 status、pull、clone https://xxx.git C:\\server\\app" },
    dir: { type: "string", description: "git 工作目录（仓库所在目录或 clone 目标目录）；省略用主机默认目录" },
    alias: { type: "string", description: "目标主机别名" },
    timeout: { type: "number", description: "超时毫秒，默认 120000" },
  },
  required: ["command"],
};
export const sessionPermission = { kind: "external_side_effect" };

export async function execute(input) {
  const conn = get(input.alias);
  if (!conn) throw new Error("未连接任何 SSH 主机。");
  const dir = input.dir || conn.remoteDir;
  if (!dir) throw new Error("需要指定 git 工作目录（dir 参数），或连接时设置 remoteDir。");
  const r = await exec(conn, `git ${input.command}`, { cwd: dir, timeout: input.timeout });
  const lines = [`[exit ${r.code}] @ ${conn.alias} (${dir})`];
  if (r.stdout) lines.push(r.stdout.replace(/\s+$/, ""));
  if (r.stderr) lines.push(`[stderr] ${r.stderr.replace(/\s+$/, "")}`);
  return { content: [{ type: "text", text: lines.join("\n") }] };
}
