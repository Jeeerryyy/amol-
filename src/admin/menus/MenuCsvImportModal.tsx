import React, { useState } from 'react';
import { Upload, X, FileSpreadsheet, AlertCircle, Check } from 'lucide-react';
import { adminFetch } from '../adminApi';

interface ParsedCsvRow {
  rowNum: number;
  name: string;
  category: string;
  description: string;
  base_price: number | null;
  special_price_override: number | null;
  serving_note: string;
  spice_level: string;
  scope: string;
  tags: string;
  badges: string;
  order_url: string;
  video_url: string;
  status: 'valid' | 'duplicate' | 'invalid';
  reason: string;
}

interface MenuCsvImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingDishes: any[];
  categories: any[];
  onImported: (message: string) => void;
  onError: (message: string) => void;
}

function parseCsvMatrix(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    rows.push(row);
  }
  return rows.filter((r) => r.some((v) => v.length > 0));
}

export const MenuCsvImportModal: React.FC<MenuCsvImportModalProps> = ({
  isOpen,
  onClose,
  existingDishes,
  categories,
  onImported,
  onError,
}) => {
  const [parsedRows, setParsedRows] = useState<ParsedCsvRow[]>([]);
  const [fileName, setFileName] = useState<string>('');
  const [skipDuplicates, setSkipDuplicates] = useState<boolean>(true);
  const [isImporting, setIsImporting] = useState<boolean>(false);

  if (!isOpen) return null;

  const existingKeys = new Set(
    existingDishes.map((d) => {
      const cat = categories.find((c) => c.id === d.category_id);
      const catName = String(cat?.name || d.category_id || '').trim().toLowerCase();
      return `${String(d.name || '').trim().toLowerCase()}::${catName}`;
    })
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv') && !file.type.includes('csv')) {
      onError('Please select a valid .csv file.');
      return;
    }
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      const matrix = parseCsvMatrix(content);
      if (matrix.length < 2) {
        onError('CSV file must contain a header row and at least one dish row.');
        setParsedRows([]);
        return;
      }

      const headers = matrix[0].map((h) => h.toLowerCase().replace(/\s+/g, '_'));
      const seenInFile = new Set<string>();

      const items: ParsedCsvRow[] = matrix.slice(1).map((cols, idx) => {
        const getVal = (key: string) => {
          const i = headers.indexOf(key);
          return i >= 0 ? String(cols[i] || '').trim() : '';
        };

        const name = getVal('name');
        const category = getVal('category') || getVal('category_id');
        const rawPrice = getVal('base_price') || getVal('price');
        const priceNum = rawPrice ? Number(rawPrice) : NaN;
        const rawSpec = getVal('special_price_override');
        const specNum = rawSpec ? Number(rawSpec) : null;

        let status: 'valid' | 'duplicate' | 'invalid' = 'valid';
        let reason = 'Ready to import';

        if (!name || !category || !Number.isFinite(priceNum) || priceNum <= 0) {
          status = 'invalid';
          reason = !name
            ? 'Missing name'
            : !category
            ? 'Missing category'
            : 'Price must be greater than 0';
        } else {
          const key = `${name.toLowerCase()}::${category.toLowerCase()}`;
          if (existingKeys.has(key) || seenInFile.has(key)) {
            status = 'duplicate';
            reason = existingKeys.has(key) ? 'Already exists in menu' : 'Duplicate in CSV';
          }
          seenInFile.add(key);
        }

        return {
          rowNum: idx + 2,
          name,
          category,
          description: getVal('description'),
          base_price: Number.isFinite(priceNum) ? priceNum : null,
          special_price_override: specNum !== null && Number.isFinite(specNum) ? specNum : null,
          serving_note: getVal('serving_note'),
          spice_level: getVal('spice_level') || 'none',
          scope: getVal('scope') || 'both',
          tags: getVal('tags') || 'veg',
          badges: getVal('badges'),
          order_url: getVal('order_url'),
          video_url: getVal('video_url'),
          status,
          reason,
        };
      });

      setParsedRows(items);
    };
    reader.readAsText(file);
  };

  const validCount = parsedRows.filter((r) => r.status === 'valid').length;
  const dupCount = parsedRows.filter((r) => r.status === 'duplicate').length;
  const invalidCount = parsedRows.filter((r) => r.status === 'invalid').length;

  const handleDownloadHeaderTemplate = () => {
    const csvHeader =
      'name,category,description,base_price,special_price_override,serving_note,spice_level,scope,tags,badges,order_url,video_url\n';
    const blob = new Blob([csvHeader], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'menu-import-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSubmit = async () => {
    if (isImporting) return;
    const rowsToSend = parsedRows.filter(
      (r) => r.status === 'valid' || (!skipDuplicates && r.status === 'duplicate')
    );
    if (rowsToSend.length === 0) {
      onError('No valid rows selected for import.');
      return;
    }

    setIsImporting(true);
    try {
      const res = await adminFetch('/api/admin/dishes/import', {
        method: 'POST',
        body: JSON.stringify({ rows: rowsToSend, skipDuplicates }),
      });
      onImported(`Imported ${res.created || 0} dish(es)${res.skipped ? `, skipped ${res.skipped}` : ''}.`);
      setParsedRows([]);
      setFileName('');
      onClose();
    } catch (err: any) {
      onError(err.message || 'CSV import failed');
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="admin-modal-backdrop" onClick={onClose}>
      <div
        className="admin-modal-content"
        style={{ maxWidth: '760px', width: '95%' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 500, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileSpreadsheet size={18} color="var(--admin-accent)" />
            <span>Import Dishes via CSV</span>
          </h2>
          <button type="button" className="admin-btn admin-btn-ghost admin-btn-sm" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <p style={{ margin: '0 0 14px', fontSize: '13px', color: 'var(--admin-text-muted)', lineHeight: 1.5 }}>
          Required columns: <code>name</code>, <code>category</code>, and <code>base_price</code>.
        </p>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '16px' }}>
          <label className="admin-btn admin-btn-primary admin-btn-sm" style={{ cursor: 'pointer' }}>
            <Upload size={14} />
            <span>{fileName ? `Selected: ${fileName}` : 'Choose a file'}</span>
            <input
              type="file"
              accept=".csv,text/csv"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
          </label>
          <button
            type="button"
            className="admin-btn admin-btn-secondary admin-btn-sm"
            onClick={handleDownloadHeaderTemplate}
          >
            Download Blank CSV Template
          </button>
        </div>

        {parsedRows.length > 0 && (
          <>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '12px' }}>
              <span className="admin-badge admin-badge-success">Valid: {validCount}</span>
              <span className="admin-badge admin-badge-warning">Duplicates: {dupCount}</span>
              <span className="admin-badge admin-badge-danger">Invalid: {invalidCount}</span>

              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', marginLeft: 'auto', fontSize: '13px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={skipDuplicates}
                  onChange={(e) => setSkipDuplicates(e.target.checked)}
                />
                <span>Skip duplicate rows</span>
              </label>
            </div>

            <div className="admin-table-wrap" style={{ maxHeight: '280px', overflowY: 'auto', marginBottom: '16px' }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Row</th>
                    <th>Name</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {parsedRows.map((r) => (
                    <tr key={r.rowNum}>
                      <td>{r.rowNum}</td>
                      <td>{r.name || '—'}</td>
                      <td>{r.category || '—'}</td>
                      <td>{r.base_price !== null ? `₹ ${r.base_price}` : '—'}</td>
                      <td>
                        <span
                          className={`admin-badge ${
                            r.status === 'valid'
                              ? 'admin-badge-success'
                              : r.status === 'duplicate'
                              ? 'admin-badge-warning'
                              : 'admin-badge-danger'
                          }`}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        >
                          {r.status === 'valid' ? <Check size={12} /> : <AlertCircle size={12} />}
                          <span>{r.reason}</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <button type="button" className="admin-btn admin-btn-secondary" disabled={isImporting} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            disabled={isImporting || (validCount === 0 && (skipDuplicates || dupCount === 0))}
            onClick={handleImportSubmit}
          >
            {isImporting ? 'Importing...' : 'Import Valid Dishes'}
          </button>
        </div>
      </div>
    </div>
  );
};
