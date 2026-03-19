import React, { useEffect, useRef, useState } from 'react'
import { getUploadHistory, downloadUploadExcel, downloadUploadCsv, getSseToken, deleteUpload } from '../../../Api'
import ViewUploadModal from './ViewUploadModal'
import './UploadDashboard.css'

const PAGE_SIZE = 5

const UploadDashboard = () => {
  const [history, setHistory]               = useState([])
  const [loading, setLoading]               = useState(true)
  const [error, setError]                   = useState('')
  const [downloading, setDownloading]       = useState(null)
  const [downloadProgress, setDownloadProgress] = useState({}) // uploadId → pct
  const downloadSseRefs                     = useRef({})       // uploadId → EventSource
  const [confirmDelete, setConfirmDelete]   = useState(null)   // { uploadId, fileName }
  const [deleteProgress, setDeleteProgress] = useState({})     // uploadId → pct
  const [viewUpload, setViewUpload]         = useState(null)
  const [page, setPage]                     = useState(0)
  const [totalCount, setTotalCount]         = useState(0)
  const sseRefs                             = useRef({})        // uploadId → EventSource

  useEffect(() => { fetchHistory(0) }, [])

  // cleanup all SSE connections on unmount
  useEffect(() => {
    const refs = sseRefs.current
    return () => { Object.values(refs).forEach(es => es.close()) }
  }, [])

  const fetchHistory = async (pageNum) => {
    setLoading(true)
    setError('')
    try {
      const res = await getUploadHistory(pageNum, PAGE_SIZE)
      setHistory(res.data.content.map(r => ({ ...r, status: r.status === 'APPROVED' ? 'DONE' : r.status })))
      setTotalCount(res.data.page.totalElements)
      setPage(pageNum)
    } catch (err) {
      setError('Failed to load upload history')
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = async (uploadId, fileName, format = 'excel') => {
    setDownloading(uploadId)
    setDownloadProgress(prev => ({ ...prev, [uploadId]: 0 }))

    try {
      // step 1 — get SSE token
      const tokenRes = await getSseToken()
      const token    = tokenRes.data.sseToken

      // step 2 — open SSE for progress
      const es = new EventSource(
        `http://localhost:8080/api/download-progress?uploadId=${uploadId}&token=${token}`
      )
      downloadSseRefs.current[uploadId] = es

      es.onmessage = async (e) => {
        const msg = e.data

        if (msg.startsWith('PROGRESS:')) {
          const pct = parseInt(msg.replace('PROGRESS:', ''))
          setDownloadProgress(prev => ({ ...prev, [uploadId]: pct }))
        }

        if (msg === 'SWITCH_TO_CSV') {
          // rows > 100k — backend says switch to CSV
          es.close()
          delete downloadSseRefs.current[uploadId]
          setDownloading(null)
          setDownloadProgress(prev => { const n = { ...prev }; delete n[uploadId]; return n })
          // re-trigger as CSV — frontend calls CSV endpoint with fresh SSE
          handleDownload(uploadId, fileName, 'csv')
        }

        if (msg === 'DONE') {
          es.close()
          delete downloadSseRefs.current[uploadId]
          setDownloadProgress(prev => { const n = { ...prev }; delete n[uploadId]; return n })
          setDownloading(null)
        }
      }

      es.onerror = () => {
        es.close()
        delete downloadSseRefs.current[uploadId]
        setDownloadProgress(prev => { const n = { ...prev }; delete n[uploadId]; return n })
        setDownloading(null)
      }

      // step 3 — trigger actual download
      const res = await (format === 'csv' ? downloadUploadCsv(uploadId) : downloadUploadExcel(uploadId))
      const ext = format === 'csv' ? '.csv' : '.xlsx'
      const url  = window.URL.createObjectURL(new Blob([res.data]))
      const link = document.createElement('a')
      link.href  = url
      link.setAttribute('download', fileName.replace(/\.[^.]+$/, '') + ext)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)

    } catch (err) {
      alert('Download failed — please try again')
      setDownloading(null)
      setDownloadProgress(prev => { const n = { ...prev }; delete n[uploadId]; return n })
    }
  }

  const handleDownloadCsv = (uploadId, fileName) =>
    handleDownload(uploadId, fileName, 'csv')

  const handleDeleteConfirmed = async () => {
    const { uploadId } = confirmDelete
    setConfirmDelete(null)

    try {
      // step 1 — get token first
      const tokenRes = await getSseToken()
      const token    = tokenRes.data.sseToken

      // step 2 — open SSE BEFORE calling delete
      // so emitter is ready when backend @Async thread starts
      const es = new EventSource(
        `http://localhost:8080/api/delete-progress?uploadId=${uploadId}&token=${token}`
      )
      sseRefs.current[uploadId] = es

      // step 3 — mark DELETING in UI IMMEDIATELY before any await
      setHistory(prev => prev.map(r =>
        r.uploadId === uploadId ? { ...r, status: 'DELETING' } : r
      ))
      setDeleteProgress(prev => ({ ...prev, [uploadId]: 0 }))

      // step 4 — attach handlers
      const cleanup = () => {
        es.close()
        delete sseRefs.current[uploadId]
        setDeleteProgress(prev => { const n = { ...prev }; delete n[uploadId]; return n })
      }

      es.onmessage = (e) => {
        const msg = e.data
        console.log('SSE delete msg:', msg)

        if (msg === 'WAITING') {
          // DB busy — semaphore full, waiting for slot
          setHistory(prev => prev.map(r =>
            r.uploadId === uploadId ? { ...r, status: 'WAITING' } : r
          ))
        }

        if (msg === 'STARTING') {
          // semaphore acquired — actually starting delete now
          setHistory(prev => prev.map(r =>
            r.uploadId === uploadId ? { ...r, status: 'DELETING' } : r
          ))
          setDeleteProgress(prev => ({ ...prev, [uploadId]: 0 }))
        }

        if (msg.startsWith('PROGRESS:')) {
          const pct = parseInt(msg.replace('PROGRESS:', ''))
          setDeleteProgress(prev => ({ ...prev, [uploadId]: pct }))
        }

        if (msg === 'DONE') {
          cleanup()
          setHistory(prev => prev.filter(r => r.uploadId !== uploadId))
          setTotalCount(prev => prev - 1)
        }

        if (msg.startsWith('ERROR:')) {
          cleanup()
          setHistory(prev => prev.map(r =>
            r.uploadId === uploadId ? { ...r, status: 'DELETE_FAILED' } : r
          ))
        }
      }

      // step 5 — NOW tell backend to start (UI already showing DELETING)
      await deleteUpload(uploadId)

      es.onerror = () => {
        // only cleanup ref — don't refresh
        // DONE event will remove row from UI when delete completes
        es.close()
        delete sseRefs.current[uploadId]
      }

    } catch (err) {
      alert('Delete failed — please try again')
    }
  }

  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  const statusBadge = (status) => {
    const cls = {
      DONE:          'badge badge--done',
      IN_PROGRESS:   'badge badge--progress',
      FAILED:        'badge badge--failed',
      CANCELLED:     'badge badge--cancelled',
      DELETING:      'badge badge--deleting',
      DELETE_FAILED: 'badge badge--failed',
      WAITING:       'badge badge--waiting',
    }
    const label = {
      DONE:          '✓ Done',
      IN_PROGRESS:   '⟳ In Progress',
      FAILED:        '✕ Failed',
      CANCELLED:     '◌ Cancelled',
      DELETING:      '🗑 Deleting...',
      DELETE_FAILED: '✕ Delete Failed',
      WAITING:       '⏳ Waiting...',
    }
    return <span className={cls[status] || 'badge'}>{label[status] || status}</span>
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return '—'
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    })
  }

  const formatRows = (count) =>
    count ? Number(count).toLocaleString('en-IN') : '—'

  return (
    <div className="ud-container">

      {viewUpload && (
        <ViewUploadModal
          uploadId={viewUpload.uploadId}
          fileName={viewUpload.fileName}
          onClose={() => setViewUpload(null)}
        />
      )}

      {confirmDelete && (
        <div className="ud-confirm-overlay" onClick={() => setConfirmDelete(null)}>
          <div className="ud-confirm-box" onClick={e => e.stopPropagation()}>
            <h4 className="ud-confirm-title">Delete Upload?</h4>
            <p className="ud-confirm-msg">
              This will permanently delete <strong>{confirmDelete.fileName}</strong> and
              all its data. This cannot be undone.
            </p>
            <div className="ud-confirm-actions">
              <button className="ud-btn ud-btn--cancel" onClick={() => setConfirmDelete(null)}>
                Cancel
              </button>
              <button className="ud-btn ud-btn--confirm-delete" onClick={handleDeleteConfirmed}>
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="ud-header">
        <div>
          <h2 className="ud-title">Upload History</h2>
          <p className="ud-sub">
            {totalCount > 0
              ? `${totalCount} upload${totalCount !== 1 ? 's' : ''} total`
              : 'All files uploaded by you'}
          </p>
        </div>
        <button className="ud-refresh-btn" onClick={() => fetchHistory(page)}>↺ Refresh</button>
      </div>

      {loading && (
        <div className="ud-state">
          <div className="ud-spinner" />
          <p>Loading uploads...</p>
        </div>
      )}

      {error && !loading && (
        <div className="ud-state ud-state--error">
          <p>{error}</p>
          <button className="ud-refresh-btn" onClick={() => fetchHistory(page)}>Retry</button>
        </div>
      )}

      {!loading && !error && history.length === 0 && (
        <div className="ud-state">
          <p className="ud-empty">No uploads yet. Go to Upload tab to get started.</p>
        </div>
      )}

      {!loading && !error && history.length > 0 && (
        <>
          <div className="ud-table-wrap">
            <table className="ud-table">
              <thead>
                <tr>
                  <th>File Name</th>
                  <th>Table</th>
                  <th>Rows</th>
                  <th>Status</th>
                  <th>Uploaded At</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {history.map((row) => (
                  <tr key={row.uploadId} className="ud-row">
                    <td className="ud-filename">
                      <span className="ud-file-icon">
                        {row.fileName?.endsWith('.csv') ? '📄' : '📊'}
                      </span>
                      {row.fileName}
                    </td>
                    <td className="ud-muted">{row.tableName || '—'}</td>
                    <td className="ud-muted">{formatRows(row.rowCount)}</td>
                    <td>
                      {statusBadge(row.status)}
                      {row.status === 'DELETING' && deleteProgress[row.uploadId] !== undefined && (
                        <div className="ud-delete-progress">
                          <div className="ud-delete-bar-track">
                            <div
                              className="ud-delete-bar"
                              style={{ width: deleteProgress[row.uploadId] + '%' }}
                            />
                          </div>
                          <span className="ud-delete-pct">
                            {deleteProgress[row.uploadId]}%
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="ud-muted">
                      {formatDate(row.createdAt)}
                      {downloading === row.uploadId && downloadProgress[row.uploadId] !== undefined && (
                        <div className="ud-delete-progress" style={{ marginTop: 6 }}>
                          <div className="ud-delete-bar-track">
                            <div
                              className="ud-download-bar"
                              style={{ width: downloadProgress[row.uploadId] + '%' }}
                            />
                          </div>
                          <span className="ud-delete-pct" style={{ color: '#007bff' }}>
                            {downloadProgress[row.uploadId]}%
                          </span>
                        </div>
                      )}
                    </td>
                    <td>
                      <div className="ud-actions">
                        <button
                          className="ud-btn ud-btn--view"
                          onClick={() => setViewUpload({ uploadId: row.uploadId, fileName: row.fileName })}
                          disabled={row.status !== 'DONE'}
                        >
                          View
                        </button>
                        <button
                          className="ud-btn ud-btn--download"
                          onClick={() => handleDownload(row.uploadId, row.fileName)}
                          disabled={row.status !== 'DONE' || downloading === row.uploadId}
                        >
                          {downloading === row.uploadId ? '...' : '↓ Excel'}
                        </button>
                        <button
                          className="ud-btn ud-btn--csv"
                          onClick={() => handleDownloadCsv(row.uploadId, row.fileName)}
                          disabled={row.status !== 'DONE' || downloading === row.uploadId + '_csv'}
                        >
                          {downloading === row.uploadId + '_csv' ? '...' : '↓ CSV'}
                        </button>
                        <button
                          className="ud-btn ud-btn--delete"
                          onClick={() => setConfirmDelete({ uploadId: row.uploadId, fileName: row.fileName })}
                          disabled={row.status === 'DELETING'}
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

          {totalPages > 1 && (
            <div className="ud-pagination">
              <button
                className="ud-page-btn"
                onClick={() => fetchHistory(page - 1)}
                disabled={page === 0}
              >
                ‹ Prev
              </button>
              <div className="ud-page-numbers">
                {Array.from({ length: totalPages }, (_, i) => (
                  <button
                    key={i}
                    className={`ud-page-num ${i === page ? 'ud-page-num--active' : ''}`}
                    onClick={() => fetchHistory(i)}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
              <button
                className="ud-page-btn"
                onClick={() => fetchHistory(page + 1)}
                disabled={page === totalPages - 1}
              >
                Next ›
              </button>
            </div>
          )}
        </>
      )}

    </div>
  )
}

export default UploadDashboard