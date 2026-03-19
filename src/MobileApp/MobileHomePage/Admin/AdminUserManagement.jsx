import React, { useEffect, useState } from 'react'
import {
  adminGetUsers, adminCreateUser, adminDeleteUser,
  adminSetEnabled, adminSetRole
} from '../../../Api'
import './Admin.css'

const ROLES = ['USER', 'MANAGER_1', 'MANAGER_2', 'ADMIN']

const AdminUserManagement = () => {
  const [users, setUsers]         = useState([])
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm]           = useState({ name: '', email: '', role: 'USER', password: '' })
  const [saving, setSaving]       = useState(false)

  useEffect(() => { fetchUsers() }, [])

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const res = await adminGetUsers()
      setUsers(res.data)
    } catch { setError('Failed to load users') }
    finally { setLoading(false) }
  }

  const handleCreate = async () => {
    if (!form.name || !form.email || !form.password) return
    setSaving(true)
    try {
      await adminCreateUser(form)
      setForm({ name: '', email: '', role: 'USER', password: '' })
      setShowCreate(false)
      fetchUsers()
    } catch (e) {
      alert(e.response?.data || 'Failed to create user')
    } finally { setSaving(false) }
  }

  const handleToggleEnabled = async (email, current) => {
    try {
      await adminSetEnabled(email, !current)
      setUsers(prev => prev.map(u =>
        u.email === email ? { ...u, enabled: !current } : u
      ))
    } catch { alert('Failed to update user') }
  }

  const handleRoleChange = async (email, role) => {
    try {
      await adminSetRole(email, role)
      setUsers(prev => prev.map(u =>
        u.email === email ? { ...u, role } : u
      ))
    } catch { alert('Failed to update role') }
  }

  const handleDelete = async (email) => {
    if (!window.confirm(`Delete user ${email}?`)) return
    try {
      await adminDeleteUser(email)
      setUsers(prev => prev.filter(u => u.email !== email))
    } catch { alert('Failed to delete user') }
  }

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <h3 className="admin-section-title">User Management</h3>
        <button className="admin-btn admin-btn--primary" onClick={() => setShowCreate(true)}>
          + Create User
        </button>
      </div>

      {/* create user form */}
      {showCreate && (
        <div className="admin-form-card">
          <h4 className="admin-form-title">New User</h4>
          <div className="admin-form-grid">
            <input className="admin-input" placeholder="Name"
              value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
            <input className="admin-input" placeholder="Email"
              value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
            <input className="admin-input" placeholder="Password" type="password"
              value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} />
            <select className="admin-input" value={form.role}
              onChange={e => setForm(p => ({ ...p, role: e.target.value }))}>
              {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div className="admin-form-actions">
            <button className="admin-btn admin-btn--ghost" onClick={() => setShowCreate(false)}>
              Cancel
            </button>
            <button className="admin-btn admin-btn--primary" onClick={handleCreate} disabled={saving}>
              {saving ? 'Creating...' : 'Create'}
            </button>
          </div>
        </div>
      )}

      {loading && <div className="admin-state">Loading users...</div>}
      {error && <div className="admin-state admin-state--error">{error}</div>}

      {!loading && !error && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.email} className="admin-row">
                  <td>{u.name}</td>
                  <td className="admin-muted">{u.email}</td>
                  <td>
                    <select
                      className="admin-role-select"
                      value={u.role}
                      onChange={e => handleRoleChange(u.email, e.target.value)}
                    >
                      {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </td>
                  <td>
                    <span className={`badge ${u.enabled ? 'badge--done' : 'badge--failed'}`}>
                      {u.enabled ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td>
                    <div className="admin-actions">
                      <button
                        className={`admin-btn ${u.enabled ? 'admin-btn--warn' : 'admin-btn--success'}`}
                        onClick={() => handleToggleEnabled(u.email, u.enabled)}
                      >
                        {u.enabled ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        className="admin-btn admin-btn--danger"
                        onClick={() => handleDelete(u.email)}
                      >
                        Delete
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

export default AdminUserManagement