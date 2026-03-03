import React, { useState } from 'react'
import './DesktopGenerateFile.css'
import axiosInstance from '../../../Api';


const DesktopGenerateFile = () => {
  const [count, setCount] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');

  const handleGenerate = async () => {
    if (!count || count < 1) {
      setError('Please enter a valid number');
      setSuccess(false);
      return;
    }
    setError('');
    setSuccess(false);
    setLoading(true);
    setProgress(0);
    setStatus('Starting...');

    try {
      // step 1 — get short lived SSE token
      const res = await axiosInstance.get('/sse-token');
      const sseToken = res.data.sseToken;

      // step 2 — SSE for progress only
      const eventSource = new EventSource(
        `http://localhost:8080/api/generate-csv?count=${count}&token=${sseToken}`,
        { withCredentials: true }
      );

      eventSource.onmessage = async (event) => {
        const data = JSON.parse(event.data);
        setProgress(data.percent);

        if (data.status === 'generating') {
          setStatus(`Generating records... ${data.percent}%`);

        } else if (data.status === 'merging') {
          setStatus(`Merging files... ${data.percent}%`);

        } else if (data.status === 'done') {
          setStatus('Downloading...');
          setProgress(100);
          eventSource.close();  // close SSE

          try {
            // step 3 — download file via axios (no OOM, streams properly)
            const fileRes = await axiosInstance.get('/download-csv', {
              responseType: 'blob',
              timeout: 300000
            });
            const url = window.URL.createObjectURL(new Blob([fileRes.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `generated_${count}_records.csv`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
            setStatus('Complete!');
            setSuccess(true);
            setLoading(false);
          } catch (downloadErr) {
            setError('Download failed. Please try again.');
            setLoading(false);
          }
        }
      };

      eventSource.onerror = () => {
        setError('Something went wrong. Please try again.');
        setLoading(false);
        setProgress(0);
        setStatus('');
        eventSource.close();
      };

    } catch (err) {
      setError('Authentication failed. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="gf-page">
      <div className="gf-card">
        <div className="gf-icon">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="12" y1="18" x2="12" y2="12"/>
            <polyline points="9 15 12 18 15 15"/>
          </svg>
        </div>

        <h2 className="gf-title">Generate Test CSV</h2>
        <p className="gf-subtitle">Specify how many records to generate and download instantly</p>

        <div className="gf-input-group">
          <label className="gf-label">Number of Records</label>
          <div className="gf-input-row">
            <input
              type="number"
              className={`gf-input ${error ? 'gf-input-error' : ''}`}
              placeholder="e.g. 100"
              min="1"
              value={count}
              disabled={loading}
              onChange={(e) => { setCount(e.target.value); setError(''); setSuccess(false); }}
              onKeyDown={(e) => e.key === 'Enter' && !loading && handleGenerate()}
            />
            <button className="gf-btn" onClick={handleGenerate} disabled={loading}>
              {loading ? <span className="gf-spinner" /> : (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="7 10 12 15 17 10"/>
                    <line x1="12" y1="15" x2="12" y2="3"/>
                  </svg>
                  Download
                </>
              )}
            </button>
          </div>

          {error && (
            <p className="gf-error">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              {error}
            </p>
          )}
          {success && !loading && (
            <p className="gf-success">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
              </svg>
              {count} records downloaded successfully!
            </p>
          )}
          {loading && (
            <div className="gf-progress-container">
              <div className="gf-progress-bar">
                <div className="gf-progress-fill" style={{ width: `${progress}%` }} />
              </div>
              <p className="gf-progress-text">{status}</p>
            </div>
          )}
        </div>

        <div className="gf-fields">
          <p className="gf-fields-label">Each record includes</p>
          <div className="gf-fields-list">
            {['ID', 'Name', 'Email', 'Amount'].map(field => (
              <span key={field} className="gf-field-tag">{field}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};


export default DesktopGenerateFile