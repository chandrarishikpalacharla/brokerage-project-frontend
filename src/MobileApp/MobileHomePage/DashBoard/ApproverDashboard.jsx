import React, { useEffect, useState } from 'react'
import { getPendingApprovals, approveUpload, rejectUpload } from '../../../Api'
import './ApproverDashboard.css'

const ApproverDashboard = () => {
  const [pending, setPending] = useState([])
  const [loading, setLoading] = useState(true)
  const [acting, setActing]   = useState(null)

  useEffect(() => { fetchPending() }, [])

  const fetchPending = async () => {
    setLoading(true)
    try {
      const res = await getPendingApprovals()
      setPending(res.data)
    } catch {}
    finally { setLoading(false) }
  }

  const handleApprove = async (uploadId) => {
    setActing(uploadId)
    try {
      await approveUpload(uploadId)
      setPending(prev => prev.filter(p => p.uploadId !== uploadId))
    } catch { alert('Failed to approve') }
    finally { setActing(null) }
  }

  const handleReject = async (uploadId) => {
    if (!window.confirm('Reject this upload? This will permanently delete all its data.')) return
    setActing(uploadId)
    try {
      await rejectUpload(uploadId)
      setPending(prev => prev.filter(p => p.uploadId !== uploadId))
    } catch { alert('Failed to reject') }
    finally { setActing(null) }
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return '—'
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    })
  }

  return (
    <div className="approver-container">

      <div className="approver-header">
        <div>
          <h2 className="approver-title">Pending Approvals</h2>
          <p className="approver-sub">
            {pending.length > 0
              ? `${pending.length} upload${pending.length !== 1 ? 's' : ''} awaiting your approval`
              : 'Uploads waiting for your review'}
          </p>
        </div>
        <button className="approver-refresh-btn" onClick={fetchPending}>↺ Refresh</button>
      </div>

      {loading && (
        <div className="approver-state">
          <div className="approver-spinner" />
          <p>Loading approvals...</p>
        </div>
      )}

      {!loading && pending.length === 0 && (
        <div className="approver-state">
          <span className="approver-empty-icon">✓</span>
          <p>No pending approvals — you're all caught up!</p>
        </div>
      )}

      {!loading && pending.length > 0 && (
        <div className="approver-table-wrap">
          <table className="approver-table">
            <thead>
              <tr>
                <th>File Name</th>
                <th>Uploaded By</th>
                <th>Rows</th>
                <th>Step</th>
                <th>Uploaded At</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pending.map(p => (
                <tr key={p.uploadId} className="approver-row">
                  <td>
                    <div className="approver-filename">
                      📄 {p.fileName}
                    </div>
                  </td>
                  <td className="approver-muted">{p.uploadedBy}</td>
                  <td className="approver-muted">
                    {p.rowCount ? Number(p.rowCount).toLocaleString('en-IN') : '—'}
                  </td>
                  <td>
                    <span className="approver-step-badge">Step {p.stepOrder}</span>
                  </td>
                  <td className="approver-muted">{formatDate(p.uploadedAt)}</td>
                  <td>
                    <div className="approver-actions">
                      <button
                        className="approver-btn approver-btn--approve"
                        onClick={() => handleApprove(p.uploadId)}
                        disabled={acting === p.uploadId}
                      >
                        {acting === p.uploadId ? '...' : '✓ Approve'}
                      </button>
                      <button
                        className="approver-btn approver-btn--reject"
                        onClick={() => handleReject(p.uploadId)}
                        disabled={acting === p.uploadId}
                      >
                        {acting === p.uploadId ? '...' : '✕ Reject'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

    </div>
  )
}

export default ApproverDashboard