import React, {
  useEffect, useLayoutEffect, useRef, useState, useCallback,
} from 'react'
import { getUploadData } from '../../../Api'
import './ViewUploadModal.css'

const PAGE_SIZE    = 1000
const ROW_HEIGHT   = 44
const VISIBLE_ROWS = 15
const BUFFER_ROWS  = 4
const MAX_ROWS     = 5000
const KEEP_ROWS    = 3000
const TRIGGER_PX   = ROW_HEIGHT * 10

const COLUMNS = ['NAME', 'EMAIL', 'AMOUNT']

export default function ViewUploadModal({ uploadId, fileName, onClose }) {

  const [rows,        setRows       ] = useState([])
  const [totalCount,  setTotalCount ] = useState(0)
  const [loading,     setLoading    ] = useState(false)
  const [initialLoad, setInitialLoad] = useState(true)
  const [error,       setError      ] = useState('')
  const [scrollTop,   setScrollTop  ] = useState(0)

  // ── refs ──────────────────────────────────────────────────────────────────
  // containerRef        — only used in useLayoutEffect to apply scroll correction
  // fetchingRef         — lock, prevents concurrent fetches
  // hasMoreRef          — stops forward fetch when all rows loaded
  // rowOffsetRef        — count of rows trimmed from front of rows[]
  // nextPageRef         — next page number for forward fetch
  // pendingScrollAdjRef — scroll correction queued after prepend/trim
  //                       still needed — without it scroll jumps on prepend/trim
  const containerRef        = useRef(null)
  const fetchingRef         = useRef(false)
  const hasMoreRef          = useRef(true)
  const rowOffsetRef        = useRef(0)
  const nextPageRef         = useRef(0)
  const pendingScrollAdjRef = useRef(0)

  // ── apply scroll correction before paint ──────────────────────────────────
  // When rows are prepended (backward fetch) or trimmed from front (forward
  // trim), DOM content height changes. This nudges scrollTop by the exact
  // same amount so visible rows don't jump. Must be useLayoutEffect (runs
  // before browser paint). containerRef is needed here to write scrollTop
  // directly to the DOM — React state scrollTop is read-only from onScroll.
  useLayoutEffect(() => {
    if (pendingScrollAdjRef.current !== 0 && containerRef.current) {
      containerRef.current.scrollTop += pendingScrollAdjRef.current
      pendingScrollAdjRef.current = 0
    }
  })

  // ─────────────────────────────────────────────────────────────────────────
  // FETCH FORWARD
  // ─────────────────────────────────────────────────────────────────────────
  const fetchNextPage = useCallback(async () => {
    if (fetchingRef.current) return
    if (!hasMoreRef.current) return

    fetchingRef.current = true
    setLoading(true)
    setError('')

    try {
      const page = nextPageRef.current
      const res  = await getUploadData(uploadId, page, PAGE_SIZE)
      const { rows: newRows, totalCount: total } = res.data

      setTotalCount(total)
      nextPageRef.current = page + 1

      setRows(prev => {
        const combined = [...prev, ...newRows]

        if (rowOffsetRef.current + combined.length >= total) {
          hasMoreRef.current = false
        }

        if (combined.length > MAX_ROWS) {
          const trimAmount = combined.length - KEEP_ROWS
          rowOffsetRef.current        += trimAmount
          pendingScrollAdjRef.current -= trimAmount * ROW_HEIGHT
          return combined.slice(trimAmount)
        }
        return combined
      })

    } catch {
      setError('Failed to load data. Please try again.')
    } finally {
      setLoading(false)
      setInitialLoad(false)
      fetchingRef.current = false

      // Re-check after fetch completes.
      // Scroll events fired while fetchingRef=true were blocked.
      // Use totalHeight and scrollTop state — consistent React values,
      // no DOM read needed, no containerRef required here.
      setTimeout(() => {
        if (!hasMoreRef.current || fetchingRef.current) return
        if (!containerRef.current) return
        if (totalHeight - scrollTop - listHeight < TRIGGER_PX) {
          fetchNextPage()
        }
      }, 0)
    }
  }, [uploadId])

  // ─────────────────────────────────────────────────────────────────────────
  // FETCH BACKWARD
  // ─────────────────────────────────────────────────────────────────────────
  const fetchPrevPage = useCallback(async () => {
    if (fetchingRef.current)       return
    if (rowOffsetRef.current <= 0) return

    const targetPage  = Math.floor((rowOffsetRef.current - 1) / PAGE_SIZE)
    const pageStart   = targetPage * PAGE_SIZE
    const windowStart = rowOffsetRef.current

    fetchingRef.current = true
    setLoading(true)
    setError('')

    try {
      const res = await getUploadData(uploadId, targetPage, PAGE_SIZE)
      const { rows: newRows } = res.data

      const usableCount = Math.min(newRows.length, windowStart - pageStart)
      if (usableCount <= 0) return

      const rowsToPrepend = newRows.slice(0, usableCount)

      rowOffsetRef.current        -= rowsToPrepend.length
      pendingScrollAdjRef.current += rowsToPrepend.length * ROW_HEIGHT

      setRows(prev => {
        const combined = [...rowsToPrepend, ...prev]

        if (combined.length > MAX_ROWS) {
          hasMoreRef.current = true
          return combined.slice(0, KEEP_ROWS)
        }
        return combined
      })

    } catch {
      setError('Failed to load data. Please try again.')
    } finally {
      setLoading(false)
      fetchingRef.current = false
    }
  }, [uploadId])

  // ── bootstrap ─────────────────────────────────────────────────────────────
  useEffect(() => { fetchNextPage() }, [fetchNextPage])

  // ── lock body scroll while modal open ─────────────────────────────────────
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])

  // ── close on Escape ───────────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // ─────────────────────────────────────────────────────────────────────────
  // SCROLL HANDLER
  // ─────────────────────────────────────────────────────────────────────────
  const onScroll = useCallback((e) => {
    const { scrollTop: st, scrollHeight, clientHeight } = e.target
    setScrollTop(st)

    if (scrollHeight - st - clientHeight < TRIGGER_PX
        && hasMoreRef.current
        && !fetchingRef.current) {
      fetchNextPage()
    }

    const absStart   = Math.floor(st / ROW_HEIGHT)
    const localStart = Math.max(0, absStart - rowOffsetRef.current)
    if (localStart < BUFFER_ROWS
        && rowOffsetRef.current > 0
        && !fetchingRef.current) {
      fetchPrevPage()
    }
  }, [fetchNextPage, fetchPrevPage])

  // ─────────────────────────────────────────────────────────────────────────
  // VIRTUAL SCROLL MATH
  // ─────────────────────────────────────────────────────────────────────────
  const listHeight    = VISIBLE_ROWS * ROW_HEIGHT
  const totalHeight   = (totalCount > 0 ? totalCount : rows.length) * ROW_HEIGHT

  const absStartIndex = Math.floor(scrollTop / ROW_HEIGHT)
  const localStart    = Math.max(0, absStartIndex - rowOffsetRef.current)
  const localEnd      = Math.min(localStart + VISIBLE_ROWS + BUFFER_ROWS, rows.length)
  const offsetY       = absStartIndex * ROW_HEIGHT
  const hasMore       = hasMoreRef.current

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="vum-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="vum-modal" onClick={e => e.stopPropagation()}>

        <div className="vum-modal-header">
          <div className="vum-header-left">
            <span className="vum-file-icon">📄</span>
            <div>
              <h3 className="vum-modal-title">{fileName}</h3>
              <p className="vum-modal-sub">
                {totalCount > 0
                  ? `${totalCount.toLocaleString()} rows`
                  : initialLoad ? 'Loading…' : `${rows.length.toLocaleString()} rows`}
              </p>
            </div>
          </div>
          <button className="vum-close-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>

        {error && (
          <div className="vum-error" role="alert">
            ⚠ {error}
            <button onClick={fetchNextPage}>Retry</button>
          </div>
        )}

        {initialLoad && (
          <div className="vum-init-load">
            <div className="vum-spinner" />
            <p>Loading data…</p>
          </div>
        )}

        {!initialLoad && !error && (
          <div className="vum-table-wrap">

            <div className="vum-thead" role="row">
              <div className="vum-cell vum-cell--idx" role="columnheader">#</div>
              {COLUMNS.map(col => (
                <div key={col} className="vum-cell vum-cell--hd" role="columnheader">{col}</div>
              ))}
            </div>

            <div
              ref={containerRef}
              className="vum-scroll"
              style={{ height: listHeight, overflowY: 'auto' }}
              onScroll={onScroll}
              role="rowgroup"
            >
              <div style={{ height: totalHeight, position: 'relative' }}>
                <div style={{ position: 'absolute', top: offsetY, width: '100%' }}>
                  {rows.slice(localStart, localEnd).map((row, i) => {
                    const absIndex = rowOffsetRef.current + localStart + i
                    return (
                      <div
                        key={absIndex}
                        className={`vum-row${absIndex % 2 === 0 ? ' vum-row--even' : ''}`}
                        style={{ height: ROW_HEIGHT }}
                        role="row"
                      >
                        <div className="vum-cell vum-cell--idx" role="cell">{absIndex + 1}</div>
                        {COLUMNS.map(col => (
                          <div key={col} className="vum-cell" role="cell" title={row[col] ?? ''}>
                            {row[col] ?? '—'}
                          </div>
                        ))}
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            {loading && (
              <div className="vum-footer vum-footer--loading">
                <div className="vum-spinner vum-spinner--sm" /> Fetching rows…
              </div>
            )}
            {!hasMore && rows.length > 0 && !loading && (
              <div className="vum-footer vum-footer--done">
                ✓ All {totalCount.toLocaleString()} rows loaded
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}