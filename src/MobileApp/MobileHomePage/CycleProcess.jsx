import { useState, useEffect, useRef } from "react";
import { submitCycleJobs, getCycleJobs, clearDoneJobs } from "../../Api";

const AMC_LIST = [
    { code: "NIPPON",  name: "Nippon India Mutual Fund"     },
    { code: "BANDHAN", name: "Bandhan Mutual Fund"          },
    { code: "ICICI",   name: "ICICI Prudential Mutual Fund" },
    { code: "HDFC",    name: "HDFC Mutual Fund"             },
    { code: "SBI",     name: "SBI Mutual Fund"              },
    { code: "AXIS",    name: "Axis Mutual Fund"             },
    { code: "KOTAK",   name: "Kotak Mutual Fund"            },
    { code: "DSP",     name: "DSP Mutual Fund"              },
    { code: "TATA",    name: "Tata Mutual Fund"             },
    { code: "UTI",     name: "UTI Mutual Fund"              },
];

const STATUS_STYLE = {
    QUEUED:  { background: "#EEEDFE", color: "#3C3489" },
    RUNNING: { background: "#E6F1FB", color: "#0C447C" },
    DONE:    { background: "#EAF3DE", color: "#27500A" },
    FAILED:  { background: "#FCEBEB", color: "#791F1F" },
};

export default function CycleProcess() {
    const [jobs,       setJobs]       = useState([]);
    const [selected,   setSelected]   = useState([]);
    const [loading,    setLoading]    = useState(false);
    const [page,       setPage]       = useState(0);
    const [totalPages, setTotalPages] = useState(1);

    const sseRefs = useRef({});

    const fetchJobs = async (p = page) => {
        try {
            const res = await getCycleJobs(p, 15);
            setJobs(res.data.content || res.data);
            setTotalPages(res.data.totalPages || 1);
        } catch (e) {
            console.error("Failed to fetch jobs", e);
        }
    };

    useEffect(() => {
        fetchJobs();
        return () => {
            Object.values(sseRefs.current).forEach(es => es.close());
        };
    }, [page]);

    // ── Subscribe to SSE for one job ──────────────────────────────────────────
    const subscribeToJob = (jobId) => {
        if (sseRefs.current[jobId]) return;

        const es = new EventSource(
            `http://localhost:8080/api/cycle/progress/${jobId}`,
            { withCredentials: true }
        );

        es.addEventListener("progress", (e) => {
            // ✅ parse all 5 fields including startedAt
            const parts        = e.data.split("|");
            const progress     = Number(parts[0]);
            const status       = parts[1];
            const rowsDeleted  = Number(parts[2]);
            const rowsInserted = Number(parts[3]);
            const startedAtRaw = parts[4] || null; // ✅ startedAt from backend

            setJobs(prev => prev.map(j =>
                j.jobId === jobId
                    ? {
                        ...j,
                        progress,
                        status,
                        rowsDeleted,
                        rowsInserted,
                        // ✅ only update startedAt if backend sent it
                        startedAt: startedAtRaw
                            ? new Date(startedAtRaw).toLocaleString()
                            : j.startedAt,
                      }
                    : j
            ));

            if (status === "DONE" || status === "FAILED") {
                es.close();
                delete sseRefs.current[jobId];
            }
        });

        es.onerror = () => {
            es.close();
            delete sseRefs.current[jobId];
        };

        sseRefs.current[jobId] = es;
    };

    // ── Submit selected AMCs ──────────────────────────────────────────────────
    const submitJobs = async () => {
        if (selected.length === 0) return;
        setLoading(true);
        try {
            const res = await submitCycleJobs(selected);
            const newJobIds = res.data.jobIds;
            await fetchJobs();
            newJobIds.forEach(jobId => subscribeToJob(jobId));
            setSelected([]);
        } catch (e) {
            console.error("Submit failed", e);
        } finally {
            setLoading(false);
        }
    };

    const clearDone = async () => {
        try {
            await clearDoneJobs();
            fetchJobs();
        } catch (e) {
            console.error("Clear failed", e);
        }
    };

    const toggleAmc   = (code) => setSelected(prev =>
        prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]);
    const selectAll   = () => setSelected(AMC_LIST.map(a => a.code));
    const deselectAll = () => setSelected([]);

    const running = jobs.filter(j => j.status === "RUNNING").length;
    const queued  = jobs.filter(j => j.status === "QUEUED").length;
    const done    = jobs.filter(j => j.status === "DONE").length;
    const failed  = jobs.filter(j => j.status === "FAILED").length;

    return (
        <div style={{ padding: "1.5rem", fontFamily: "sans-serif", maxWidth: 1100, margin: "0 auto" }}>

            <h2 style={{ fontSize: 20, fontWeight: 500, marginBottom: "1.5rem" }}>
                AMC Cycle Process
            </h2>

            {/* ── Metrics ── */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: 12, marginBottom: "1.5rem" }}>
                {[
                    { label: "Total",   value: jobs.length, color: "#111"    },
                    { label: "Running", value: running,     color: "#185FA5" },
                    { label: "Queued",  value: queued,      color: "#534AB7" },
                    { label: "Done",    value: done,        color: "#3B6D11" },
                ].map(m => (
                    <div key={m.label} style={{ background: "#f5f5f3", borderRadius: 8, padding: "1rem" }}>
                        <div style={{ fontSize: 12, color: "#888", marginBottom: 4 }}>{m.label}</div>
                        <div style={{ fontSize: 24, fontWeight: 500, color: m.color }}>{m.value}</div>
                    </div>
                ))}
            </div>

            {/* ── AMC Selection ── */}
            <div style={{ background: "#fff", border: "0.5px solid #ddd", borderRadius: 12, padding: "1rem 1.25rem", marginBottom: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                    <span style={{ fontSize: 13, fontWeight: 500, color: "#888" }}>
                        Select AMCs to run ({selected.length} selected)
                    </span>
                    <div style={{ display: "flex", gap: 8 }}>
                        <button onClick={selectAll}
                            style={{ fontSize: 12, padding: "4px 12px", border: "0.5px solid #ccc", borderRadius: 6, background: "transparent", cursor: "pointer", color: "#555" }}>
                            Select all
                        </button>
                        <button onClick={deselectAll}
                            style={{ fontSize: 12, padding: "4px 12px", border: "0.5px solid #ccc", borderRadius: 6, background: "transparent", cursor: "pointer", color: "#555" }}>
                            Deselect all
                        </button>
                    </div>
                </div>

                {/* AMC Cards */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 8, marginBottom: 16 }}>
                    {AMC_LIST.map(amc => {
                        const isSelected = selected.includes(amc.code);
                        const isRunning  = jobs.some(j =>
                            j.amcCode === amc.code &&
                            (j.status === "RUNNING" || j.status === "QUEUED")
                        );
                        return (
                            <div key={amc.code} onClick={() => !isRunning && toggleAmc(amc.code)}
                                style={{
                                    padding: "10px 14px", borderRadius: 8,
                                    cursor: isRunning ? "not-allowed" : "pointer",
                                    border: isSelected ? "2px solid #378ADD" : "0.5px solid #ddd",
                                    background: isRunning ? "#f0f7ff" : isSelected ? "#E6F1FB" : "#fafafa",
                                    transition: "all 0.15s",
                                }}>
                                <div style={{ fontSize: 13, fontWeight: 500, color: "#111", marginBottom: 2 }}>{amc.code}</div>
                                <div style={{ fontSize: 11, color: "#888" }}>{amc.name}</div>
                                {isRunning && (
                                    <div style={{ fontSize: 10, color: "#185FA5", marginTop: 4 }}>Already running</div>
                                )}
                            </div>
                        );
                    })}
                </div>

                <div style={{ display: "flex", gap: 10 }}>
                    <button onClick={submitJobs} disabled={loading || selected.length === 0}
                        style={{
                            padding: "8px 24px", fontSize: 13, border: "none", borderRadius: 8,
                            background: loading || selected.length === 0 ? "#aaa" : "#378ADD",
                            color: "#fff", cursor: loading || selected.length === 0 ? "not-allowed" : "pointer",
                        }}>
                        {loading ? "Submitting..." : `Run ${selected.length} AMC${selected.length !== 1 ? "s" : ""}`}
                    </button>
                    <button onClick={clearDone}
                        style={{ padding: "8px 16px", fontSize: 13, background: "transparent", color: "#E24B4A", border: "0.5px solid #E24B4A", borderRadius: 8, cursor: "pointer" }}>
                        Clear done
                    </button>
                </div>
            </div>

            {/* ── Job Table ── */}
            <div style={{ background: "#fff", border: "0.5px solid #ddd", borderRadius: 12, padding: "1rem 1.25rem" }}>
                <div style={{ fontSize: 13, color: "#888", marginBottom: 12, fontWeight: 500 }}>Job queue</div>
                <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                        <thead>
                            <tr>
                                {["AMC", "Status", "Progress", "Rows deleted", "Rows inserted", "Retry", "Started at"].map(h => (
                                    <th key={h} style={{ textAlign: "left", padding: "8px 12px", fontSize: 12, color: "#888", fontWeight: 500, borderBottom: "0.5px solid #eee" }}>
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {jobs.length === 0 ? (
                                <tr>
                                    <td colSpan={7} style={{ textAlign: "center", padding: "2rem", color: "#aaa", fontSize: 13 }}>
                                        No jobs yet — select AMCs and click Run
                                    </td>
                                </tr>
                            ) : jobs.map(job => (
                                <tr key={job.id} style={{ borderBottom: "0.5px solid #f0f0f0" }}>
                                    <td style={{ padding: "10px 12px" }}>
                                        <div style={{ fontWeight: 500, fontSize: 13 }}>{job.amcCode}</div>
                                        <div style={{ fontSize: 11, color: "#888" }}>
                                            {AMC_LIST.find(a => a.code === job.amcCode)?.name || ""}
                                        </div>
                                    </td>
                                    <td style={{ padding: "10px 12px" }}>
                                        <span style={{
                                            display: "inline-block", padding: "2px 10px",
                                            borderRadius: 6, fontSize: 11, fontWeight: 500,
                                            ...(STATUS_STYLE[job.status] || { background: "#eee", color: "#555" })
                                        }}>
                                            {job.status}
                                        </span>
                                    </td>
                                    <td style={{ padding: "10px 12px", minWidth: 130 }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                            <div style={{ flex: 1, background: "#f0f0f0", borderRadius: 4, height: 6 }}>
                                                <div style={{
                                                    width: `${job.progress}%`, height: 6, borderRadius: 4,
                                                    background: job.status === "FAILED" ? "#E24B4A"
                                                              : job.status === "DONE"   ? "#639922"
                                                              : "#378ADD",
                                                    transition: "width 0.4s"
                                                }} />
                                            </div>
                                            <span style={{ fontSize: 11, color: "#888", minWidth: 28 }}>{job.progress}%</span>
                                        </div>
                                    </td>
                                    <td style={{ padding: "10px 12px", color: "#E24B4A", fontSize: 12 }}>{job.rowsDeleted ?? "-"}</td>
                                    <td style={{ padding: "10px 12px", color: "#3B6D11", fontSize: 12 }}>{job.rowsInserted ?? "-"}</td>
                                    <td style={{ padding: "10px 12px", color: "#888",    fontSize: 12 }}>{job.retryCount}/{job.maxRetries}</td>
                                    <td style={{ padding: "10px 12px", color: "#888",    fontSize: 12 }}>
                                        {/* ✅ already formatted string from SSE — no need to parse again */}
                                        {job.startedAt || "-"}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {totalPages > 1 && (
                    <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
                        <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}
                            style={{ padding: "5px 14px", fontSize: 12, border: "0.5px solid #ccc", borderRadius: 6, background: "transparent", cursor: page === 0 ? "not-allowed" : "pointer", color: "#555" }}>
                            Prev
                        </button>
                        <span style={{ fontSize: 12, color: "#888", alignSelf: "center" }}>{page + 1} / {totalPages}</span>
                        <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}
                            style={{ padding: "5px 14px", fontSize: 12, border: "0.5px solid #ccc", borderRadius: 6, background: "transparent", cursor: page >= totalPages - 1 ? "not-allowed" : "pointer", color: "#555" }}>
                            Next
                        </button>
                    </div>
                )}
            </div>

            {failed > 0 && (
                <div style={{ marginTop: "1rem", padding: "10px 16px", background: "#FCEBEB", border: "0.5px solid #F09595", borderRadius: 8, fontSize: 13, color: "#791F1F" }}>
                    {failed} AMC job{failed > 1 ? "s" : ""} failed — check error_message in DB
                </div>
            )}
        </div>
    );
}