import React, { useEffect, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import './UserUpload.css';
import UploadProgress from './UploadProgress';
import { tablecolumns, saveMapping, getSavedMapping, getTableNames, getMappingNames } from '../../../Api';

const ALLOWED_EXTENSIONS = ['.csv', '.xlsx', '.xls'];
const isFileAllowed = (file) =>
  ALLOWED_EXTENSIONS.some(ext => file.name.toLowerCase().endsWith(ext));

const UserUpload = () => {
  const [dragging, setDragging]               = useState(false);
  const [fileName, setFileName]               = useState(null);
  const [type, setType]                       = useState('idle');
  const [uploadcolumns, setUploadcolums]      = useState([]);
  const [dbcolumns, setDbcolumns]             = useState([]);
  const [mappingcolumns, setMappingcolumns]   = useState({});
  const [file, setFile]                       = useState(null);
  const [toast, setToast]                     = useState({ show: false, message: '', type: '' });
  const [frozen, setFrozen]                   = useState(false);
  const [freezing, setFreezing]               = useState(false);
  const [showUpload, setShowUpload]           = useState(false);

  const [tableNames, setTableNames]           = useState([]);
  const [mappingNames, setMappingNames]       = useState([]);
  const [selectedTable, setSelectedTable]     = useState('');
  const [selectedMapping, setSelectedMapping] = useState('');
  const [mappingName, setMappingName]         = useState('');
  const [dateFormat, setDateFormat]           = useState('');

  const showToast = (message, type = 'error') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: '' }), 3000);
  };

  useEffect(() => {
    getTableNames()
      .then(res => setTableNames(res.data))
      .catch(() => showToast('Failed to load table names.', 'error'));
  }, []);

  const handleTableSelect = async (table) => {
    setSelectedTable(table);
    setSelectedMapping('');
    setMappingNames([]);
    setDbcolumns([]);
    if (!table) return;
    try {
        const [mappingRes, colRes] = await Promise.all([
            getMappingNames(table),
            tablecolumns(table)
        ]);
        console.log('mappingNames:', mappingRes.data);
        console.log('dbcolumns:', colRes.data);  // ← what does this show?
        setMappingNames(mappingRes.data);
        setDbcolumns(colRes.data);
    } catch (e) {
        console.error('handleTableSelect error:', e); // ← what error?
        showToast('Failed to load table data.', 'error');
    }
};

  const loadExistingMapping = async () => {
    if (!selectedTable || !selectedMapping) {
      showToast('Please select both a table and a mapping.', 'error');
      return;
    }
    try {
      const response = await getSavedMapping(selectedTable, selectedMapping);
      if (response.status === 200 && response.data) {
        setMappingcolumns(response.data);
        setFrozen(true);
        showToast('Mapping loaded! Click Edit to change it.', 'success');
      }
    } catch (e) {
      showToast('No mapping found for this selection.', 'error');
    }
  };

  const usedColumns = Object.values(mappingcolumns).filter(v => v !== '');

  const getAvailableOptions = (col) => {
    const currentValue = mappingcolumns[col];
    return dbcolumns.filter(dbCol =>
      !usedColumns.includes(dbCol) || dbCol === currentValue
    );
  };

  const readFile = (file) => {
    if (file.name.endsWith('.csv')) {
      const slice  = file.slice(0, 2048);
      const reader = new FileReader();
      reader.onload = (e) => {
        const firstLine = e.target.result.split('\n')[0];
        const columns   = firstLine.split(',').map(c =>
          c.trim().replace(/"/g, '').replace(/\r/g, '')
        );
        setUploadcolums(columns);
        const initMapping = {};
        columns.forEach(col => { initMapping[col] = ''; });
        setMappingcolumns(initMapping);
      };
      reader.readAsText(slice);
    } else {
      const slice  = file.slice(0, 100 * 1024);
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const workbook = XLSX.read(e.target.result, { type: 'binary', sheetRows: 1 });
          const sheet    = workbook.Sheets[workbook.SheetNames[0]];
          const json     = XLSX.utils.sheet_to_json(sheet, { header: 1 });
          const columns  = json[0] || [];
          setUploadcolums(columns);
          const initMapping = {};
          columns.forEach(col => { initMapping[col] = ''; });
          setMappingcolumns(initMapping);
        } catch (e) {
          const fullReader = new FileReader();
          fullReader.onload = (e2) => {
            const workbook = XLSX.read(e2.target.result, { type: 'binary', sheetRows: 1 });
            const sheet    = workbook.Sheets[workbook.SheetNames[0]];
            const json     = XLSX.utils.sheet_to_json(sheet, { header: 1 });
            const columns  = json[0] || [];
            setUploadcolums(columns);
            const initMapping = {};
            columns.forEach(col => { initMapping[col] = ''; });
            setMappingcolumns(initMapping);
          };
          fullReader.readAsBinaryString(file);
        }
      };
      reader.readAsBinaryString(slice);
    }
  };

  const handleFile = async (file) => {
    if (!file) return;
    if (!isFileAllowed(file)) {
      showToast('Only CSV and Excel files are supported.', 'error');
      return;
    }
    setFileName(file.name);
    setFile(file);
    readFile(file);
    setTimeout(() => setType('mapping'), 1000);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleClick = () => document.getElementById('fileInput').click();

  const fileSize = (bytes) => {
    if (bytes < 1024)               return bytes + ' B';
    if (bytes < 1024 * 1024)        return (bytes / 1024).toFixed(2) + ' KB';
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
  };


  const handleMappingColumns = (uploadCol, dbCol) => {
    if (frozen) return;
    setMappingcolumns(prev => ({ ...prev, [uploadCol]: dbCol }));
  };

  const handleFreeze = async () => {
    if (!selectedTable) {
      showToast('Please select a table first.', 'error');
      return;
    }
    const allMapped = Object.values(mappingcolumns).every(v => v !== '');
    if (!allMapped) {
      showToast('Please map all columns before freezing.', 'error');
      return;
    }
    if (!mappingName.trim()) {
      showToast('Please enter a mapping name before freezing.', 'error');
      return;
    }
    setFreezing(true);
    try {
      await saveMapping({
        tableName:   selectedTable || 'UploadData',
        mappingName: mappingName.trim(),
        mapping:     mappingcolumns,
      });
      setFrozen(true);
      showToast('Mapping saved and locked! ✅', 'success');
    } catch (e) {
      showToast('Failed to save mapping. Please try again.', 'error');
    } finally {
      setFreezing(false);
    }
  };

  const handleEdit = () => {
    setFrozen(false);
    showToast('Mapping unlocked. Make changes and freeze again.', 'success');
  };

  return (
    <div className="upload-page">

      <div className={`toast ${toast.type} ${toast.show ? 'show' : ''}`}>
        <span className="toast-icon">{toast.type === 'error' ? '⛔' : '✅'}</span>
        {toast.message}
      </div>

      {/* ── Upload Box ── */}
      {type === 'idle' && (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
          <div
            className={`upload-box ${dragging ? 'dragging' : ''}`}
            onClick={handleClick}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            <div className="upload-icon-wrap">{fileName ? '✅' : '📁'}</div>
            <div className="upload-text">
              <p className="primary">{fileName ? fileName : 'Drop your file here'}</p>
              <p className="secondary">
                {fileName ? 'File ready to upload' : <> or <span>click to browse</span></>}
              </p>
            </div>
            <span className={`upload-badge ${fileName ? 'success' : ''}`}>
              {fileName ? 'File Selected' : 'CSV / Excel'}
            </span>
            <input
              id="fileInput" type="file" accept=".xlsx,.xls,.csv"
              style={{ display: 'none' }}
              onChange={(e) => handleFile(e.target.files[0])}
            />
          </div>
        </div>
      )}

      {/* ── Mapping Page ── */}
      {type === 'mapping' && (
        <div className="mapping-page">

          {/* File Card */}
          <div className="file-card">
            <div className="file-left">
              <span className="file-icon">📄</span>
              <div>
                <p className="file-name">{file?.name}</p>
                <p className="file-size">{file ? fileSize(file.size) : ''}</p>
              </div>
            </div>
            <span className={`file-status ${frozen ? 'frozen' : ''}`}>
              {frozen ? '🔒 Frozen' : '✓ Ready'}
            </span>
          </div>

          {/* Load Existing Mapping */}
          <div className="load-mapping-panel">
            <span className="load-label">📂 Load existing mapping:</span>
            <select className="table-select" value={selectedTable} onChange={(e) => handleTableSelect(e.target.value)} disabled={frozen}>
              <option value="">-- table --</option>
              {tableNames.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            {selectedTable && (
              <select className="table-select" value={selectedMapping} onChange={(e) => setSelectedMapping(e.target.value)} disabled={frozen}>
                <option value="">-- mapping --</option>
                {mappingNames.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            )}
            <button disabled={!selectedTable || !selectedMapping || frozen} onClick={loadExistingMapping}>
              Load →
            </button>
          </div>

          {/* Mapping Table */}
          <div className="mapping-section">
            <div className="mapping-header-row">
              <div className="mapping-header-cell">📂 File Column</div>
              <div className="mapping-arrow-gap" />
              <div className="mapping-header-cell">🗄️ DB Column</div>
            </div>
            {uploadcolumns.map((col, i) => (
              <div className="mapping-row" key={i}>
                <div className="mapping-left">
                  <span className="column-pill">
                    <span className="column-index">{i + 1}</span>
                    <span className="column-name">{col}</span>
                  </span>
                </div>
                <div className="mapping-arrow">→</div>
                <div className="mapping-right">
                  <SearchDropdown
                    value={mappingcolumns[col] || ''}
                    options={getAvailableOptions(col)}
                    onChange={(val) => handleMappingColumns(col, val)}
                    disabled={frozen}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Action Row */}
          <div className="action-row">
            {!frozen && (
              <input
                className="mapping-name-input"
                type="text"
                placeholder="Enter mapping name e.g. salary_upload"
                value={mappingName}
                onChange={(e) => setMappingName(e.target.value)}
              />
            )}

            <select className="table-select" value={dateFormat} onChange={(e) => setDateFormat(e.target.value)} disabled={frozen}>
              <option value="">-- date format --</option>
              <option value="dd/MM/yyyy">dd/MM/yyyy — India/UK</option>
              <option value="MM/dd/yyyy">MM/dd/yyyy — US</option>
              <option value="yyyy-MM-dd">yyyy-MM-dd — ISO</option>
              <option value="dd-MM-yyyy">dd-MM-yyyy</option>
            </select>

            {frozen ? (
              <button className="edit-btn" onClick={handleEdit}>✏️ Edit Mapping</button>
            ) : (
              <button className="freeze-btn" onClick={handleFreeze} disabled={freezing}>
                {freezing ? 'Saving...' : '🔒 Freeze Mapping'}
              </button>
            )}

            <button
              className="save-btn"
              disabled={!frozen}
              style={{ opacity: frozen ? 1 : 0.4, cursor: frozen ? 'pointer' : 'not-allowed' }}
              onClick={() => setShowUpload(true)}
            >
              Upload File →
            </button>

            {showUpload && (
              <div className="up-upload-overlay">
                <UploadProgress
                  file={file}
                  tableName={selectedTable}
                  dateFormat={dateFormat}
                  mappingName={mappingName || selectedMapping}
                  onDone={() => {
                    setShowUpload(false);
                    setType('idle');
                  }}
                />
              </div>
            )}
          </div>

        </div>
      )}
    </div>
  );
};

// ── SearchDropdown ──
const SearchDropdown = ({ value, options, onChange, disabled = false }) => {
  const [search, setSearch]   = useState('');
  const [open, setOpen]       = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0, width: 0 });
  const controlRef            = useRef(null);
  const menuRef               = useRef(null);

  const filtered = options.filter(opt =>
    opt.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        controlRef.current && !controlRef.current.contains(e.target) &&
        menuRef.current    && !menuRef.current.contains(e.target)
      ) { setOpen(false); setSearch(''); }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleOpen = () => {
    if (disabled) return;
    if (!open && controlRef.current) {
      const rect = controlRef.current.getBoundingClientRect();
      setMenuPos({ top: rect.bottom + window.scrollY + 4, left: rect.left + window.scrollX, width: rect.width });
    }
    setOpen(!open);
  };

  return (
    <div className="search-dropdown">
      <div ref={controlRef} className={`search-dropdown-control ${disabled ? 'locked' : ''}`} onClick={handleOpen}>
        <span className={value ? 'selected-value' : 'placeholder'}>{value || '-- select --'}</span>
        <span className="dropdown-arrow">{disabled ? '🔒' : '▼'}</span>
      </div>
      {open && !disabled && (
        <div ref={menuRef} className="search-dropdown-menu"
          style={{ top: menuPos.top, left: menuPos.left, width: menuPos.width }}>
          <input className="search-dropdown-input" type="text" placeholder="Search..."
            value={search} onChange={(e) => setSearch(e.target.value)} autoFocus />
          <div className="search-dropdown-list">
            {filtered.length === 0
              ? <div className="search-dropdown-empty">No options found</div>
              : filtered.map(opt => (
                <div key={opt}
                  className={`search-dropdown-option ${value === opt ? 'active' : ''}`}
                  onClick={() => { onChange(opt); setOpen(false); setSearch(''); }}>
                  {opt}
                </div>
              ))
            }
          </div>
        </div>
      )}
    </div>
  );
};

export default UserUpload;