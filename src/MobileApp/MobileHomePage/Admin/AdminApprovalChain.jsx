import React, { useEffect, useState } from 'react'
import {
  adminGetUsers, adminGetManagers,
  adminGetChain, adminSaveChain, adminDeleteChain
} from '../../../Api'
import './Admin.css'

const AdminApprovalChain = () => {
  const [users, setUsers]               = useState([])
  const [managers, setManagers]         = useState([])
  const [selectedUser, setSelectedUser] = useState('')
  const [chain, setChain]               = useState([])
  const [loading, setLoading]           = useState(false)
  const [saving, setSaving]             = useState(false)
  const [isExisting, setIsExisting]     = useState(false)  // ✅ track if flow already exists

  useEffect(() => {
    adminGetUsers().then(r => setUsers(r.data.filter(u => u.role === 'USER')))
    adminGetManagers().then(r => setManagers(r.data))
  }, [])

  const loadChain = async (email) => {
    setSelectedUser(email)
    setIsExisting(false)
    if (!email) { setChain([]); return }
    setLoading(true)
    try {
      const res = await adminGetChain(email)
      const mapped = res.data.map(c => ({ approverEmail: c.approverEmail, stepOrder: c.stepOrder }))
      setChain(mapped)
      setIsExisting(mapped.length > 0)  // ✅ if steps exist → modify mode
    } catch {
      setChain([])
      setIsExisting(false)
    } finally {
      setLoading(false)
    }
  }

  const addStep = () => {
    const nextStep = chain.length + 1
    setChain(prev => [...prev, { approverEmail: managers[0]?.email || '', stepOrder: nextStep }])
  }

  const removeStep = (index) => {
    setChain(prev => prev
      .filter((_, i) => i !== index)
      .map((s, i) => ({ ...s, stepOrder: i + 1 }))
    )
  }

  const updateApprover = (index, email) => {
    setChain(prev => prev.map((s, i) =>
      i === index ? { ...s, approverEmail: email } : s
    ))
  }

  const handleSave = async () => {
    if (!selectedUser) return
    // ✅ different confirm message for modify vs create
    const confirmMsg = isExisting
      ? 'This will modify the existing approval chain. Continue?'
      : 'Create a new approval chain for this user?'
    if (!window.confirm(confirmMsg)) return

    setSaving(true)
    try {
      await adminSaveChain(selectedUser, chain)
      setIsExisting(true)  // ✅ after save, it is now existing
      alert(isExisting ? 'Chain updated ✅' : 'Chain created ✅')
    } catch {
      alert('Failed to save chain')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteChain = async () => {
    if (!selectedUser) return
    if (!window.confirm('Delete entire chain for this user?')) return
    await adminDeleteChain(selectedUser)
    setChain([])
    setIsExisting(false)  // ✅ reset to create mode after delete
  }

  return (
    <div className="admin-section">

      {/* Header with status badge */}
      <div className="admin-section-header">
        <h3 className="admin-section-title">Approval Chain</h3>
        {selectedUser && !loading && (
          <span style={{
            fontSize: 12,
            padding: '3px 12px',
            borderRadius: 20,
            background: isExisting ? '#d1fae5' : '#fef3c7',
            color: isExisting ? '#065f46' : '#92400e',
            fontWeight: 600,
            border: `1px solid ${isExisting ? '#6ee7b7' : '#fcd34d'}`
          }}>
            {isExisting ? '✓ Flow exists — modifying' : '⚠ No flow — create new'}
          </span>
        )}
      </div>

      {/* User selector */}
      <div className="admin-chain-selector">
        <label className="admin-label">Select User</label>
        <select
          className="admin-input admin-input--wide"
          value={selectedUser}
          onChange={e => loadChain(e.target.value)}
        >
          <option value="">— select a user —</option>
          {users.map(u => (
            <option key={u.email} value={u.email}>{u.name} ({u.email})</option>
          ))}
        </select>
      </div>

      {selectedUser && (
        <>
          {loading && <div className="admin-state">Loading chain...</div>}

          {!loading && (
            <div className="admin-chain-wrap">

              {/* Empty state — create mode */}
              {chain.length === 0 && (
                <div className="admin-state">
                  No approval chain set — click <strong>+ Add Step</strong> to create one.
                </div>
              )}

              {/* Chain steps */}
              {chain.map((step, i) => (
                <div key={i} className="admin-chain-step">
                  <div className="admin-chain-step-badge">{step.stepOrder}</div>
                  <select
                    className="admin-input admin-input--wide"
                    value={step.approverEmail}
                    onChange={e => updateApprover(i, e.target.value)}
                  >
                    {managers.map(m => (
                      <option key={m.email} value={m.email}>
                        {m.name} — {m.role} ({m.email})
                      </option>
                    ))}
                  </select>
                  <button
                    className="admin-btn admin-btn--danger admin-btn--sm"
                    onClick={() => removeStep(i)}
                  >
                    ✕
                  </button>
                </div>
              ))}

              {/* Action buttons */}
              <div className="admin-chain-actions">
                <button className="admin-btn admin-btn--ghost" onClick={addStep}>
                  + Add Step
                </button>

                {chain.length > 0 && (
                  <button
                    className="admin-btn admin-btn--danger admin-btn--sm"
                    onClick={handleDeleteChain}
                  >
                    Clear All
                  </button>
                )}

                <button
                  className="admin-btn admin-btn--primary"
                  onClick={handleSave}
                  disabled={saving || chain.length === 0}
                >
                  {saving
                    ? 'Saving...'
                    : isExisting
                      ? '✎ Update Chain'   // ✅ modify label
                      : '+ Create Chain'   // ✅ create label
                  }
                </button>
              </div>

            </div>
          )}
        </>
      )}
    </div>
  )
}

export default AdminApprovalChain