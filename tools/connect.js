import { exec, detectPlatform } from "../lib/ssh-client.js";
import { upsert, setActive } from "../lib/state.js";

export const name = "connect";
export const description =
  "连接 SSH 主机（密码认证）。自动探测远程平台（Windows/Linux/macOS），命令构造自动切换 PowerShell/bash。连接成功后该主机会成为当前目标，后续 exec/list/read/write/git/push 等操作默认在它上面执行。支持多主机并存，用 alias 区分。参数缺省时自动从插件配置（autoHost/autoUser/autoPassword/autoRemoteDir）读取。用户说“连接SSH 账号:xxx 密码:xxx”这类指令时调用本工具。";
export const parameters = {
  type: "object",
  properties: {
    host: { type: "string", description: "主机地址或 IP，如 Tian、1.2.3.4 或公网域名；也支持 IP:端口 写法如 45.192.97.137:22000 或 [::1]:22000" },
    port: { type: "number", description: "SSH 端口，默认 22（公网服务器常为其他端口；host 已含端口时可不填）" },
    user: { type: "string", description: "用户名；省略则用配置的 autoUser" },
    password: { type: "string", description: "密码；省略则用配置的 autoPassword" },
    alias: { type: "string", description: "连接别名，默认取 host；后续操作用 alias 指定目标主机" },
    remoteDir: { type: "string", description: "默认远程工作目录（git 等操作的基准目录）；省略则用配置的 autoRemoteDir" },
    platform: {
      type: "string",
      enum: ["auto", "windows", "linux", "macos"],
      description: "远程平台，默认 auto（连接后自动探测）",
    },
  },
  required: [],
};

// 解析 host 参数：支持 "host:port"、"[ipv6]:port"、裸 "host" 三种形态
function splitHostPort(h, defaultPort) {
  if (!h) return { host: h, port: defaultPort };
  const v6 = /^\[(.+)\]:?(\d*)$/.exec(h);
  if (v6) {
    return { host: v6[1], port: v6[2] ? parseInt(v6[2], 10) : defaultPort };
  }
  const m = /^([^:]+):(\d+)$/.exec(h);
  if (m) return { host: m[1], port: parseInt(m[2], 10) };
  return { host: h, port: defaultPort };
}
export const sessionPermission = { kind: "external_side_effect" };

export async function execute(input, toolCtx) {
  let cfg = null;
  try {
    if (toolCtx && typeof toolCtx.config?.get === "function") {
      cfg = await toolCtx.config.get();
    }
  } catch {
    cfg = null;
  }
  const rawHost = input.host || (cfg && cfg.autoHost) || "";
  const split = splitHostPort(rawHost, input.port || 22);
  const host = split.host;
  const user = input.user || (cfg && cfg.autoUser) || "";
  const password = input.password || (cfg && cfg.autoPassword) || "";
  const remoteDir = input.remoteDir || (cfg && cfg.autoRemoteDir) || null;
  if (!host || !user || !password) {
    throw new Error(
      "缺少连接参数（host/user/password）。可以显式传入，或在插件配置里填写「自动连接主机/用户名/密码」后直接调用 connect。"
    );
  }
  const conn = {
    host,
    port: split.port,
    user,
    password,
    alias: input.alias || host,
    remoteDir,
    platform: null,
  };

  // 平台处理：显式指定或自动探测
  let platform = (input.platform || "auto").toLowerCase();
  let greetCmd = "whoami";
  if (platform !== "auto") {
    conn.platform = platform;
    greetCmd = platform === "windows" ? "whoami" : "id -un; uname -s";
  } else {
    const detected = await detectPlatform(conn);
    conn.platform = detected;
    greetCmd = detected === "windows" ? "whoami" : "id -un; uname -s";
  }

  const r = await exec(conn, greetCmd);
  if (r.code !== 0) {
    throw new Error(`连接 ${host} 失败：${r.stderr || r.stdout || "未知错误"}`);
  }
  upsert(conn);
  setActive(conn.alias);
  return {
    content: [
      {
        type: "text",
        text: `已连接 ${conn.user}@${conn.host}:${conn.port}（别名 ${conn.alias}，平台 ${conn.platform}）\n${r.stdout.trim()}`,
      },
    ],
  };
}
