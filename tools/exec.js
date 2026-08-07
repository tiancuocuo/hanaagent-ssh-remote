import { exec } from "../lib/ssh-client.js";
import { get } from "../lib/state.js";

export const name = "exec";
export const description =
  "在已连接的 SSH 主机上执行命令（远程默认 shell 为 PowerShell）。未指定 alias 时使用当前活动主机。返回 stdout、stderr 与退出码。用于远程查服务、看进程、读日志、启停、部署等。";
export const parameters = {
  type: "object",
  properties: {
    command: { type: "string", description: "远程执行的命令，按 PowerShell 语法" },
    alias: { type: "string", description: "目标主机别名，省略用当前活动主机" },
    cwd: { type: "string", description: "远程工作目录；省略则用主机的默认目录" },
    timeout: { type: "number", description: "超时毫秒，默认 60000" },
  },
  required: ["command"],
};
export const sessionPermission = { kind: "external_side_effect" };

export async function execute(input) {
  const conn = get(input.alias);
  if (!conn) throw new Error("未连接任何 SSH 主机。先用 connect 连接，或指定 alias。");
  const r = await exec(conn, input.command, {
    cwd: input.cwd || conn.remoteDir || undefined,
    timeout: input.timeout,
  });
  const lines = [`[exit ${r.code}] @ ${conn.alias}`];
  if (r.stdout) lines.push(r.stdout.replace(/\s+$/, ""));
  if (r.stderr) lines.push(`[stderr] ${r.stderr.replace(/\s+$/, "")}`);
  return { content: [{ type: "text", text: lines.join("\n") }] };
}
