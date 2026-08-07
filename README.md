# HanaAgent SSH Remote 🚀

> **HanaAgent** plugin — SSH remote control for **Windows / Linux / macOS**, with binary-safe file transfer, remote git, and **auto remote mode** via LAN shared folders.
>
> **HanaAgent** 插件 —— 通过 SSH 远程操控主机（Windows/Linux/macOS 自动适配）：远程命令、文件读写与传输、git 操作。支持局域网共享文件夹工作目录**自动进入远程模式**。

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20Linux%20%7C%20macOS-blue)
![Version](https://img.shields.io/badge/version-0.1.0-green)

---

## ✨ What is this? / 这是什么？

**EN** — HanaAgent SSH Remote is a plugin for the [HanaAgent](https://github.com/liliMozi/openhanako) platform. It turns your Hana agent into a powerful remote operator: connect to any SSH host (LAN workstation or public cloud server), run commands, read/write files, transfer binaries over SFTP, and execute git operations — all through natural language. It automatically adapts commands to the remote platform (PowerShell on Windows, bash on Linux/macOS), and can **enter remote mode automatically** just by pointing your working directory at a mapped LAN shared folder.

**中文** — HanaAgent SSH Remote 是 [HanaAgent](https://github.com/liliMozi/openhanako) 平台的一个插件。它让你的 Hana 助手变成一台强大的远程操控台：连接任意 SSH 主机（局域网工作站或公网云服务器），执行命令、读写文件、SFTP 传输二进制、远程 git 操作，全程自然语言驱动。它会自动适配远程平台（Windows 用 PowerShell，Linux/macOS 用 bash），并且只要把工作目录切到局域网共享文件夹，就能**自动进入远程模式**。

---

## 🎯 Features / 功能特性

| Capability | 能力 | 说明 |
|---|---|---|
| `connect` / `disconnect` | 连接管理 | 密码认证，多主机并存（alias 区分），自动探测平台 |
| `exec` | 远程命令 | PowerShell / bash 自动切换，UTF-8 输出，超时控制 |
| `list` | 列目录 | Windows 返回结构化 JSON，Unix 返回 `ls -la` |
| `read` / `write` | 文件读写 | base64 二进制安全，自动检测非 UTF-8 内容 |
| `push` / `pull` | 文件传输 | SFTP 二进制安全上传 / 下载 |
| `remove` | 删除 | 跨平台安全删除（`Remove-Item` / `rm`） |
| `git` | 远程 git | status / pull / clone / checkout 等全套操作 |
| `status` | 状态查看 | 活动主机、连接列表、默认远程目录 |
| **Auto Remote Mode** | 共享目录自动远程 | 工作目录命中 `sharePath` 时，会话自动切换到该主机远程模式 |

### Design highlights / 设计亮点

- **Dual-platform command construction** — the same conversation can manage a Windows workstation and a Linux server; quoting (`psQuote` / `bashQuote`) prevents injection and path breakage.
- **Binary-safe file I/O** — base64 encoding with automatic UTF-8 detection, no encoding mangling.
- **Connection pool** — multiple hosts coexist, switch with `alias`, default target follows the active host.
- **Auto remote mode** — the killer feature: set your Hana working directory to a mapped LAN share (e.g. `\\Tian\\lx2\\1`), and every operation in the conversation targets that remote host automatically. No manual connect needed.

---

## 📦 Installation / 安装

1. Download / clone this repository into your Hana plugin directory:
   ```bash
   # Windows
   git clone https://github.com/tiancuocuo/hanaagent-ssh-remote.git %USERPROFILE%\.hanako\plugins\ssh-remote
   ```
2. Restart HanaAgent (or reload the plugin).
3. Install the only dependency:
   ```bash
   cd %USERPROFILE%\.hanako\plugins\ssh-remote && npm install
   ```
4. The plugin registers 10 tools: `ssh-remote_connect`, `ssh-remote_exec`, `ssh-remote_read`, `ssh-remote_write`, `ssh-remote_list`, `ssh-remote_push`, `ssh-remote_pull`, `ssh-remote_remove`, `ssh-remote_git`, `ssh-remote_status`.

> Requires HanaAgent ≥ 0.170.0.

---

## 🚀 Usage / 使用方法

### Quick start / 快速开始

Just tell your agent in natural language:

```text
连接 SSH 账号:root 密码:xxxx 主机:1.2.3.4 端口:22
```

Then:

```text
在服务器上查看当前目录
读取 /etc/nginx/nginx.conf
执行 git status
上传 C:\local\app.zip 到 /srv/app.zip
```

That's it. No tool names to remember — the agent routes everything through the active SSH host.

### Auto Remote Mode via LAN shared folder / 场景A：共享文件夹自动远程

This is the flagship scenario. **Configure in the plugin settings:**

| Setting | 配置项 | Meaning / 含义 |
|---|---|---|
| `sharePath` | 共享路径 | e.g. `\\Tian\\lx2\\1` — when the Hana working directory matches this, auto remote mode activates |
| `autoHost` | 自动连接主机 | e.g. `Tian` (LAN hostname) or a public IP |
| `autoUser` | 自动连接用户名 | SSH username |
| `autoPassword` | 自动连接密码 | SSH password (stored locally only) |
| `autoRemoteDir` | 远程工作目录 | Remote working directory, e.g. `D:\\LX2\\1` |

Then simply set your Hana working directory to the shared path. Every question like *"what's running on this host?"* is answered from the **remote** machine, not your local one. 🌟

### Multi-host management / 多主机管理

```text
连接 SSH 账号:root 密码:xxx 主机:45.192.97.137 端口:22000 别名:prod
连接 SSH 账号:tian 密码:yyy 主机:Tian 别名:lan
```

Operations default to the active host; target a specific host anytime with `别名:prod`.

---

## ⚙️ Configuration / 配置

All connection defaults can be set in the Hana settings UI (SSH Remote section):

```jsonc
{
  "sharePath": "\\\\Tian\\lx2\\1",   // 共享路径：命中即自动远程模式
  "autoHost": "Tian",                // 自动连接主机（局域网主机名或公网 IP）
  "autoUser": "tian",                // SSH 用户名
  "autoPassword": "",                // SSH 密码（仅存本机）
  "autoRemoteDir": "D:\\LX2\\1"      // 远程默认工作目录
}
```

Passwords are stored locally only and are never logged or transmitted except to your SSH host.

---

## 🏗️ How it works / 技术原理

```
Hana conversation
      │
      ▼
ssh-remote plugin (ssh2)
      │  auto platform detect: uname -s → windows | linux | macos
      ├── exec      → PowerShell / bash  command construction
      ├── read/write→ base64 + [IO.File]::ReadAllBytes / base64 -d
      ├── push/pull → SFTP fastPut / fastGet
      ├── git       → git <cmd> in remoteDir
      └── auto mode → cwd matches sharePath → auto connect + switch
```

- **Platform detection**: `uname -s` probe; failure falls back to Windows semantics.
- **Encoding**: everything is UTF-8 at the boundary; binary content auto-detects and switches to base64.
- **Safety**: path quoting per platform; 60–180s timeouts; 30s keepalive; destructive `remove` requires agent confirmation.

---

## 🛡️ Security notes / 安全说明

- Password auth only (no key files handled yet — feel free to contribute!).
- Credentials live in the local plugin config, never in the repo.
- Destructive operations (`remove`) are designed to require explicit user confirmation before execution.
- All remote operations are real system actions — use on hosts you own.

---

## ⭐ Like it? Give us a star! / 喜欢就点个 Star 吧！

If HanaAgent SSH Remote saves you time, **please hit the ★ Star button** on this repo — it's the best fuel for open-source development. Issues, PRs, and feature ideas are all welcome. 🙏

如果你觉得这个插件好用，**麻烦点个 ⭐ Star**，这是开源项目最好的燃料。Issue、PR、功能建议统统欢迎。🙏

---

## 📄 License / 许可证

[MIT](LICENSE) © Tiancuo

Built for [HanaAgent](https://github.com/liliMozi/openhanako) — 为 HanaAgent 而生。
