// SSH 客户端封装：基于 ssh2，双平台支持（Windows PowerShell / Linux bash）
// 连接对象 conn.platform: 'windows' | 'linux' | 'macos'（unix 分支共用 bash 语义）
// 统一处理：UTF-8 输出、路径转义、超时、base64 文件读写、sftp 传输
import ssh2 from "ssh2";

const { Client } = ssh2;

const PS_UTF8 = "[Console]::OutputEncoding=[Text.Encoding]::UTF8; ";

export function isUnix(conn) {
  return conn && conn.platform && conn.platform !== "windows";
}

// PowerShell 单引号字符串转义（'' 表示一个单引号）
export function psQuote(p) {
  return "'" + String(p).replace(/'/g, "''") + "'";
}

// bash 单引号字符串转义（'\'' 表示一个单引号）
export function bashQuote(p) {
  return "'" + String(p).replace(/'/g, "'\\''") + "'";
}

export function quotePath(p, conn) {
  return isUnix(conn) ? bashQuote(p) : psQuote(p);
}

function connectOpts(conn) {
  return {
    host: conn.host,
    port: conn.port || 22,
    username: conn.user,
    password: conn.password,
    readyTimeout: 15000,
    keepaliveInterval: 30000,
  };
}

export function exec(conn, command, { cwd, timeout = 60000 } = {}) {
  return new Promise((resolve, reject) => {
    const client = new Client();
    let fullCmd;
    if (isUnix(conn)) {
      fullCmd = cwd ? `cd ${bashQuote(cwd)} && ${command}` : command;
    } else {
      const parts = [PS_UTF8];
      if (cwd) parts.push(`Set-Location -LiteralPath ${psQuote(cwd)};`);
      parts.push(command);
      fullCmd = parts.join(" ");
    }
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      client.end();
      reject(new Error(`SSH 命令超时（${timeout}ms）：${command.slice(0, 80)}`));
    }, timeout);
    client.on("ready", () => {
      client.exec(fullCmd, (err, stream) => {
        if (err) {
          clearTimeout(timer);
          client.end();
          return reject(err);
        }
        stream.on("close", (code) => {
          clearTimeout(timer);
          client.end();
          resolve({ code, stdout, stderr });
        });
        stream.on("data", (d) => {
          stdout += d.toString("utf8");
        });
        stream.stderr.on("data", (d) => {
          stderr += d.toString("utf8");
        });
      });
    });
    client.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    client.connect(connectOpts(conn));
  });
}

// 探测远程平台：执行 uname -s，成功即 unix 系，失败即 windows
export async function detectPlatform(conn, { timeout = 15000 } = {}) {
  try {
    const r = await exec(conn, "uname -s", { timeout });
    const out = (r.stdout || "").trim().toLowerCase();
    if (r.code === 0 && out) {
      if (out.includes("darwin")) return "macos";
      if (out.includes("linux") || out.includes("freebsd")) return "linux";
      return "unix";
    }
  } catch {
    /* ignore */
  }
  return "windows";
}

export async function readFile(conn, remotePath, { timeout = 60000 } = {}) {
  let r;
  if (isUnix(conn)) {
    r = await exec(conn, `base64 -w0 ${bashQuote(remotePath)}`, { timeout });
  } else {
    r = await exec(conn, `[Convert]::ToBase64String([IO.File]::ReadAllBytes(${psQuote(remotePath)}))`, {
      timeout,
    });
  }
  if (r.code !== 0) throw new Error(`读取失败: ${r.stderr || r.stdout}`);
  return Buffer.from(r.stdout.trim(), "base64");
}

export async function writeFile(conn, remotePath, data, { timeout = 120000 } = {}) {
  const b64 = Buffer.isBuffer(data)
    ? data.toString("base64")
    : Buffer.from(String(data), "utf8").toString("base64");
  let r;
  if (isUnix(conn)) {
    r = await exec(conn, `printf '%s' '${b64}' | base64 -d > ${bashQuote(remotePath)}`, { timeout });
  } else {
    r = await exec(
      conn,
      `[IO.File]::WriteAllBytes(${psQuote(remotePath)}, [Convert]::FromBase64String('${b64}'))`,
      { timeout }
    );
  }
  if (r.code !== 0) throw new Error(`写入失败: ${r.stderr || r.stdout}`);
  return true;
}

export async function listDir(conn, remotePath, { timeout = 60000 } = {}) {
  let r;
  if (isUnix(conn)) {
    r = await exec(conn, `ls -la --time-style=long-iso ${bashQuote(remotePath)}`, { timeout });
    if (r.code !== 0) throw new Error(`列目录失败: ${r.stderr || r.stdout}`);
    return r.stdout;
  }
  r = await exec(
    conn,
    `[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes((Get-ChildItem -LiteralPath ${psQuote(remotePath)} | Select-Object PSIsContainer,Length,LastWriteTime,Name | ConvertTo-Json -Compress)))`,
    { timeout }
  );
  if (r.code !== 0) throw new Error(`列目录失败: ${r.stderr || r.stdout}`);
  return Buffer.from(r.stdout.trim(), "base64").toString("utf8");
}

export async function removePath(conn, remotePath, { recursive = false } = {}) {
  let r;
  if (isUnix(conn)) {
    r = await exec(conn, `rm ${recursive ? "-rf" : "-f"} -- ${bashQuote(remotePath)}`);
  } else {
    const flag = recursive ? " -Recurse -Force" : " -Force";
    r = await exec(conn, `Remove-Item -LiteralPath ${psQuote(remotePath)}${flag}`);
  }
  if (r.code !== 0) throw new Error(`删除失败: ${r.stderr || r.stdout}`);
  return true;
}

export function sftpTransfer(conn, { local, remote, direction, timeout = 180000 } = {}) {
  return new Promise((resolve, reject) => {
    const client = new Client();
    const timer = setTimeout(() => {
      client.end();
      reject(new Error("SFTP 传输超时"));
    }, timeout);
    client.on("ready", () => {
      client.sftp((err, sftp) => {
        if (err) {
          clearTimeout(timer);
          client.end();
          return reject(err);
        }
        const done = (e) => {
          clearTimeout(timer);
          client.end();
          e ? reject(e) : resolve(true);
        };
        if (direction === "upload") sftp.fastPut(local, remote, done);
        else sftp.fastGet(remote, local, done);
      });
    });
    client.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    client.connect(connectOpts(conn));
  });
}
