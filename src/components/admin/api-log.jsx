// src/components/admin/api-log.jsx
// Admin → API Log: the last 15 VaultRE syncs (old admin/vault-re/log-index.blade.php).
import { desc } from "drizzle-orm";
import { db } from "@/db";
import * as t from "@/db/schema";
import { stamp } from "@/lib/admin/inbox";

/** synced_at is stored in UTC (like the old site) → Melbourne time */
function melb(v) {
  if (!v) return "-";
  const d = new Date(String(v).replace(" ", "T") + "Z");
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Melbourne", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return stamp(`${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`);
}

export default async function ApiLog() {
  const logs = await db.select().from(t.vaultReSyncLogs).orderBy(desc(t.vaultReSyncLogs.syncedAt)).limit(15);
  return (
    <div className="p-2 p-md-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="fs-3 fw-bold text-dark m-0">API Log</h1>
      </div>
      <div className="card shadow-sm border-0">
        <div className="card-header bg-white border-bottom border-warning border-3">
          <h5 className="m-0 text-dark fw-bold">VaultRE Sync History</h5>
        </div>
        <div className="table-responsive">
          <table className="table table-bordered mb-0">
            <thead className="table-light">
              <tr>
                <th className="fw-bold text-dark" style={{ width: 50 }}>
                  SL
                </th>
                {[["Status", 100], ["Created", 90], ["Updated", 90], ["Skipped", 90], ["Images", 110], ["Duration", 100], ["Error"], ["Synced At", 160]].map(([h, w]) => (
                  <th key={h} className="fw-bold text-dark" style={w ? { width: w } : undefined}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {logs.length ? (
                logs.map((l, i) => (
                  <tr key={l.id}>
                    <td className="align-middle">{i + 1}</td>
                    <td className="align-middle">
                      {l.status === "success" ? (
                        <span className="badge bg-success">Success</span>
                      ) : l.status === "partial" ? (
                        <span className="badge bg-warning text-dark">Partial</span>
                      ) : (
                        <span className="badge bg-danger">Failed</span>
                      )}
                    </td>
                    <td className="align-middle">{l.propertiesCreated}</td>
                    <td className="align-middle">{l.propertiesUpdated}</td>
                    <td className="align-middle">{l.propertiesSkipped}</td>
                    <td className="align-middle">{l.imagesDownloaded}</td>
                    <td className="align-middle">{Number(l.durationSeconds ?? 0)}s</td>
                    <td className="align-middle">
                      {l.errorMessage ? <span className="text-danger small" style={{ whiteSpace: "pre-line" }}>{l.errorMessage}</span> : <span className="text-muted small">—</span>}
                    </td>
                    <td className="align-middle small">{melb(l.syncedAt)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9} className="text-center text-muted py-4">
                    No sync logs found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
