import React, { useRef, useState, useEffect } from 'react';
import './UploadProgress.css';
import axiosInstance, { getUploadStatus, uploadChunk } from '../../../Api';

const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080';

const UploadProgress = ({ file, tableName, mappingName, dateFormat, onDone }) => {

  const [status, setStatus]                 = useState('idle');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [insertProgress, setInsertProgress] = useState(0);
  const [phase, setPhase]                   = useState('idle');
  const [message, setMessage]               = useState('');
  const [stats, setStats]                   = useState({ rows: '', time: '', speed: '' });
  const cancelRef                           = useRef(false);
  const eventSourceRef                      = useRef(null);
  const uploadIdRef = useRef(crypto.randomUUID())

  useEffect(() => {
    return () => {
      if (eventSourceRef.current) eventSourceRef.current.close();
    };
  }, []);

  const CHUNK_SIZE       = 1* 1024 * 1024; // 1MB
  const PARALLEL_UPLOADS = 4;

  const handleUpload = async () => {
    if (!file) return;

    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    setStatus('uploading');
    setPhase('uploading');
    setMessage('Preparing upload...');
    setUploadProgress(0);
    setInsertProgress(0);
    setStats({ rows: '', time: '', speed: '' });
    cancelRef.current = false;

    try {

      // STEP 1 — Get SSE token + email FIRST
      setMessage('Connecting...');
      const tokenRes  = await axiosInstance.get('/sse-token');
      const sseToken  = tokenRes.data.sseToken;

      // STEP 2 — compute hash
      setMessage('Computing file hash...');
      const firstSlice = file.slice(0, 1 * 1024 * 1024);
      const lastSlice  = file.slice(Math.max(0, file.size - 1 * 1024 * 1024));
      const combined   = new Blob([firstSlice, lastSlice]);
      const hashBuffer = await crypto.subtle.digest('SHA-256', await combined.arrayBuffer());
      const fileHash   = Array.from(new Uint8Array(hashBuffer))
                             .map(b => b.toString(16).padStart(2, '0')).join('');

      const uploadId = uploadIdRef.current;
      const totalChunks = Math.ceil(file.size / CHUNK_SIZE);

      // STEP 3
        try {
            const activeRes = await axiosInstance.get('/upload-active');
            console.log('active check:', activeRes.data);
            console.log('current uploadId:', uploadId);
            if (activeRes.data.active && activeRes.data.uploadId !== uploadId) {
                setStatus('error');
                setMessage('Another upload is already in progress. Please wait for it to complete.');
                return;
            }
        } catch (err) {
            console.warn('Could not check upload status:', err);
        }

      // STEP 4 — Connect SSE
      const es = new EventSource(`${BASE_URL}/api/upload-progress?token=${sseToken}`);
      eventSourceRef.current = es;

      es.onmessage = (e) => {
        const msg = e.data;
        if (msg.startsWith('WAITING:')) {
          setMessage(msg.replace('WAITING:', '').trim());
          return;
        }
        if (msg.startsWith('ROWS:'))        setStats(prev => ({ ...prev, rows:  msg.replace('ROWS:', '') }));
        else if (msg.startsWith('TIME:'))   setStats(prev => ({ ...prev, time:  msg.replace('TIME:', '') }));
        else if (msg.startsWith('SPEED:'))  setStats(prev => ({ ...prev, speed: msg.replace('SPEED:', '') }));
        else if (msg.startsWith('ERROR:')) {
          setStatus('error');
          setMessage(msg.replace('ERROR:', '').trim());
          es.close();
        }
        else if (msg === 'DONE') {
          setStatus('done');
          setPhase('done');
          setUploadProgress(100);
          setInsertProgress(100);
          setMessage('Upload complete!');
          es.close();
        }
        else {
          const pct = parseInt(msg);
          if (!isNaN(pct)) {
            setPhase('processing');
            setInsertProgress(pct);
            setMessage(`Inserting into DB... ${pct}%`);
          }
        }
      };

      es.onerror = () => {
        setStatus(prev => {
          if (prev !== 'done') {
            setMessage('Connection lost — click Retry to resume');
            es.close();
            return 'error';
          }
          return prev;
        });
      };

      // Wait 300ms for SSE to connect
      await new Promise(r => setTimeout(r, 300));

      // STEP 5 — Check which chunks already done
      const statusRes       = await getUploadStatus(fileHash);
      const completedChunks = new Set(statusRes.data.completedChunks);

      let forceReupload = false;
      if (completedChunks.size >= totalChunks) {
        const confirmed = window.confirm(
          `This file was already uploaded before.\n\nClick OK to re-upload and overwrite.\nClick Cancel to skip.`
        );
        if (!confirmed) {
          setStatus('idle');
          setPhase('idle');
          setMessage('');
          if (eventSourceRef.current) { eventSourceRef.current.close(); eventSourceRef.current = null; }
          return;
        }
        forceReupload = true;
      } else if (completedChunks.size > 0) {
        setMessage(`Resuming — ${completedChunks.size}/${totalChunks} chunks already done`);
      }

      // STEP 6 — sendChunk helper
      const sendChunk = async (i, force = false) => {
        const start = i * CHUNK_SIZE;
        const end   = Math.min(start + CHUNK_SIZE, file.size);
        const chunk = file.slice(start, end);

        const formData = new FormData();
        formData.append('file',          chunk);
        formData.append('fileName',      fileHash);
        formData.append('chunkIndex',    i);
        formData.append('totalChunks',   totalChunks);
        formData.append('uploadId', uploadId);      
        formData.append('originalFileName', file.name) 
        formData.append('tableName',     tableName);
        formData.append('mappingName',   mappingName);
        formData.append('dateFormat',    dateFormat);
        formData.append('sseToken',      sseToken);
        formData.append('forceReupload', forceReupload ? 'true' : 'false');
        formData.append('isResumeInit',  force ? 'true' : 'false');

        try {
            await uploadChunk(formData);
        } catch (err) {
            if (err.response?.status === 429) {
                setStatus('error');
                setMessage('Server busy — please try again in a few minutes');
                throw err;
            }
            throw err;
        }
        return true;
      };

      // STEP 7 — Send chunk 0 ALONE first
      let completed = forceReupload ? 0 : completedChunks.size;

      if (!cancelRef.current) {
        const chunk0Sent = await sendChunk(0, true);
        if (chunk0Sent) {
          completed++;
          setUploadProgress(Math.round((completed / totalChunks) * 100));
        }
      }

      // STEP 8 — Send remaining chunks in parallel batches
      for (let i = 1; i < totalChunks; i += PARALLEL_UPLOADS) {
        if (cancelRef.current) break;

        const batch = [];
        for (let j = i; j < Math.min(i + PARALLEL_UPLOADS, totalChunks); j++) {
          batch.push(sendChunk(j));
        }

        const results = await Promise.all(batch);
        completed += results.filter(r => r === true).length;

        const pct = Math.round((completed / totalChunks) * 100);
        setUploadProgress(Math.min(pct, 100));
        setMessage(`Uploading... ${Math.min(pct, 100)}%`);
      }

      if (!cancelRef.current) {
        setPhase('processing');
        setMessage('All chunks sent! Inserting into DB...');
      }

    } catch (err) {
      console.error(err);
      setStatus('error');
      setMessage('Upload failed — retry will resume from where it stopped');
      if (eventSourceRef.current) eventSourceRef.current.close();
    }
  };

  const handleCancel = () => {
    cancelRef.current = true;

    // ✅ Fixed: use uploadIdRef.current instead of undefined `upload`
    if (uploadIdRef.current) {
      axiosInstance.post(`/upload-cancel?uploadId=${uploadIdRef.current}`)
        .catch(() => {}); // fire and forget, don't crash if it fails
      uploadIdRef.current = crypto.randomUUID(); 
    }

    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    setStatus('idle');
    setPhase('idle');
    setUploadProgress(0);
    setInsertProgress(0);
    setMessage('');
    setStats({ rows: '', time: '', speed: '' });
  };

  const isIdle      = status === 'idle';
  const isUploading = status === 'uploading';
  const isDone      = status === 'done';
  const isError     = status === 'error';

  return (
    <div className="up-prog">

      {/* ── Header ── */}
      <div className="up-prog__header">
        <div className="up-prog__file-info">
          <span className="up-prog__file-icon">
            {file?.name?.endsWith('.csv') ? '📄' : '📊'}
          </span>
          <div>
            <p className="up-prog__file-name">{file?.name}</p>
            <p className="up-prog__file-sub">{tableName} / {mappingName}</p>
          </div>
        </div>

        <span className={`up-prog__badge up-prog__badge--${status}`}>
          {isIdle                                && '● Ready'}
          {isUploading && phase === 'uploading'  && '↑ Uploading'}
          {isUploading && phase === 'processing' && '⚙ Processing'}
          {isDone                                && '✓ Done'}
          {isError                               && '✕ Error'}
        </span>
      </div>

      {/* ── Phase 1: Upload bar ── */}
      {(phase === 'uploading' || phase === 'processing' || phase === 'done') && (
        <div className="up-prog__phase">
          <p className="up-prog__phase-label">📤 Sending file</p>
          <div className="up-prog__bar-wrap">
            <div className="up-prog__bar">
              <div
                className={`up-prog__bar-fill ${isDone ? 'up-prog__bar-fill--done' : ''}`}
                style={{ width: uploadProgress + '%' }}
              />
            </div>
            <span className="up-prog__pct">{uploadProgress}%</span>
          </div>
        </div>
      )}

      {/* ── Phase 2: DB insert bar ── */}
      {(phase === 'processing' || phase === 'done') && (
        <div className="up-prog__phase">
          <p className="up-prog__phase-label">⚙️ Inserting into DB</p>
          <div className="up-prog__bar-wrap">
            <div className="up-prog__bar">
              <div
                className={`up-prog__bar-fill ${isDone ? 'up-prog__bar-fill--done' : ''}`}
                style={{ width: insertProgress + '%' }}
              />
            </div>
            <span className="up-prog__pct">{insertProgress}%</span>
          </div>
        </div>
      )}

      {/* ── Status message ── */}
      {message && (
        <p className={`up-prog__msg ${isDone ? 'up-prog__msg--done' : ''} ${isError ? 'up-prog__msg--error' : ''}`}>
          {message}
        </p>
      )}

      {/* ── Stats after done ── */}
      {isDone && stats.time && (
        <div className="up-prog__stats">
          <div className="up-prog__stat">
            <span className="up-prog__stat-label">⏱ Time</span>
            <span className="up-prog__stat-value">{stats.time}</span>
          </div>
          <div className="up-prog__stat">
            <span className="up-prog__stat-label">📦 Rows inserted</span>
            <span className="up-prog__stat-value">{stats.rows}</span>
          </div>
          <div className="up-prog__stat">
            <span className="up-prog__stat-label">⚡ Speed</span>
            <span className="up-prog__stat-value">{stats.speed}</span>
          </div>
        </div>
      )}

      {/* ── Actions ── */}
      <div className="up-prog__actions">
        {(isIdle || isError) && (
          <button className="up-prog__btn up-prog__btn--start" onClick={handleUpload}>
            {isError ? '↺ Retry Upload' : '↑ Start Upload'}
          </button>
        )}
        {isUploading && (
          <button className="up-prog__btn up-prog__btn--cancel" onClick={handleCancel}>
            ✕ Cancel
          </button>
        )}
        {isDone && (
          <button className="up-prog__btn up-prog__btn--done" onClick={onDone}>
            ✓ Continue
          </button>
        )}
      </div>

    </div>
  );
};

export default UploadProgress;