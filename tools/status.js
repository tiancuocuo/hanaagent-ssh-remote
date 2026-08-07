import { list, getActiveAlias } from "../lib/state.js";

export const name = "status";
export const description =
  "查看远程模式状态：当前活动主机、已连接主机列表（含平台）、默认远程目录。当工作目录是共享文件夹（如 \\\\Tian\\lx2）时，Agent 应先用本工具确认是否处于远程模式、目标是谁。";
export const parameters = {
  type: "object",
  properties: {
    alias: { type: "string", description: "只看某个别名的状态（可选）" },
  },
};
export const sessionPermission = { readOnly: true };

export async function execute(input) {
  const all = list();
  const active = getActiveAlias();
  if (all.length === 0) {
    return {
      content: [
        {
          type: "text",
          text: "远程模式未激活：当前为本机操作。需要连接主机时用 connect（如“连接SSH 账号:xxx 密码:xxx”），或把工作目录切到已映射的共享文件夹。",
        },
      ],
    };
  }
  const lines = [`活动主机：${active || "无"}`];
  for (const c of all) {
    lines.push(
      `- ${c.alias}: ${c.user}@${c.host}:${c.port}（${c.platform || "未知平台"}）${c.remoteDir ? `，默认目录 ${c.remoteDir}` : ""}`
    );
  }
  return { content: [{ type: "text", text: lines.join("\n") }] };
}
