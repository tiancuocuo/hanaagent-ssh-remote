// 连接池与活动主机状态（模块级，插件运行时单例）
const connections = new Map();
let active = null;

export function upsert(conn) {
  connections.set(conn.alias, conn);
}

export function get(alias) {
  if (alias) return connections.get(alias) || null;
  return active ? connections.get(active) || null : null;
}

export function list() {
  return [...connections.values()];
}

export function remove(alias) {
  connections.delete(alias);
  if (active === alias) active = null;
}

export function setActive(alias) {
  active = alias;
}

export function getActiveAlias() {
  return active;
}

export function clear() {
  connections.clear();
  active = null;
}
