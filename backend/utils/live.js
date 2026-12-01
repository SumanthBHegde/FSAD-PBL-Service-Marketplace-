// Member 1: live updates with Server-Sent Events (prd.md section 17.1).
// Keeps every open /api/events stream per user and pushes short change notices to them.
const clients = new Map(); // userId -> Set of open responses
const admins = new Set(); // ids of connected admins

export function addClient(user, res) {
  const id = String(user._id);
  if (!clients.has(id)) clients.set(id, new Set());
  clients.get(id).add(res);
  if (user.role === "admin") admins.add(id);
  // A comment line every 25 s stops proxies from closing an idle connection.
  const ping = setInterval(() => res.write(": ping\n\n"), 25000);
  res.on("close", () => {
    clearInterval(ping);
    clients.get(id).delete(res);
    if (!clients.get(id).size) { clients.delete(id); admins.delete(id); }
  });
}

// notify([customerId, professionalId, "admins"], "booking", { id, status })
// "admins" means every connected admin. Send ids and statuses only, never whole records.
export function notify(userIds, type, data = {}) {
  const ids = new Set(userIds.flatMap((id) => id === "admins" ? [...admins] : id ? [String(id)] : []));
  const message = "event: " + type + "\ndata: " + JSON.stringify(data) + "\n\n";
  for (const id of ids) for (const res of clients.get(id) ?? []) res.write(message);
}
