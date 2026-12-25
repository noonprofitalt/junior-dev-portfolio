'use client';

import React, { useState, useRef } from 'react';
import { CandidateRecord, TestTrack } from '@/types/assessment';
import { formatTrackLabel } from '@/lib/questions-dulsco';
import { parseCsvRow } from '@/lib/metrics';
import { X, Upload, Download, Share2, FileSpreadsheet } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';

interface BulkImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBulkImportSuccess: (candidates: CandidateRecord[]) => void;
}

const KNOWN_TRACK_ALIASES: Record<string, TestTrack> = {
  DULSCO: 'DULSCO_L2',
  DULSCO_L2: 'DULSCO_L2',
  DULSCO_QB1: 'DULSCO_L2_QB1',
  DULSCO_L2_QB1: 'DULSCO_L2_QB1',
  QB1: 'DULSCO_L2_QB1',
  DULSCO_QB2: 'DULSCO_L2_QB2',
  DULSCO_L2_QB2: 'DULSCO_L2_QB2',
  QB2: 'DULSCO_L2_QB2',
  GENERAL: 'GENERAL',
  HOSPITALITY: 'HOSPITALITY',
  INDUSTRIAL: 'INDUSTRIAL',
  HEALTHCARE: 'HEALTHCARE',
  DRIVING: 'DRIVING',
  TRANSPORT: 'DRIVING',
  AGRICULTURE: 'AGRICULTURE',
};

function resolveCsvTrack(rawInput: string | undefined, fallbackTrack: string): TestTrack {
  const cleaned = (rawInput || '').trim();
  if (!cleaned) return fallbackTrack;
  const upper = cleaned.toUpperCase().replace(/[\s-]+/g, '_');
  if (KNOWN_TRACK_ALIASES[upper]) return KNOWN_TRACK_ALIASES[upper];
  return cleaned;
}

export function BulkImportModal({
  isOpen,
  onClose,
  onBulkImportSuccess,
}: BulkImportModalProps) {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [defaultTrack, setDefaultTrack] = useState<string>('DULSCO_L2');
  const [bulkCsvText, setBulkCsvText] = useState<string>('');
  const [importing, setImporting] = useState(false);
  const [bulkResults, setBulkResults] = useState<CandidateRecord[] | null>(null);

  if (!isOpen) return null;

  const getTestUrl = (token: string) => {
    if (typeof window !== 'undefined') {
      return `${window.location.origin}/t/${token}`;
    }
    return `/t/${token}`;
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      if (content.trim()) {
        setBulkCsvText(content.trim());
        showToast(`Loaded ${file.name}`, 'success');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleProcessImport = async () => {
    if (!bulkCsvText.trim()) {
      showToast('Paste candidate rows or choose a CSV file first', 'error');
      return;
    }
    setImporting(true);

    try {
      const lines = bulkCsvText.trim().split('\n');
      const candidatesPayload = lines
        .map((line) => {
          const parts = parseCsvRow(line);
          if (!parts[0]) return null;
          if (parts[0].toLowerCase() === 'name' || parts[0].toLowerCase() === 'full name') return null;

          const fullName = parts[0];
          const targetRole = parts[1] || formatTrackLabel(defaultTrack);
          let phone = '';
          let track: TestTrack = defaultTrack;

          if (parts.length === 4) {
            phone = parts[2] || '';
            track = resolveCsvTrack(parts[3], defaultTrack);
          } else if (parts.length >= 5) {
            phone = parts[3] || '';
            track = resolveCsvTrack(parts[4], defaultTrack);
          } else if (parts.length === 3) {
            phone = parts[2] || '';
          }

          return {
            fullName,
            targetRole,
            branchName: 'Kurunegala Head Office',
            phone,
            testTrack: track,
          };
        })
        .filter(Boolean);

      if (candidatesPayload.length === 0) {
        showToast('No valid candidate rows found', 'error');
        setImporting(false);
        return;
      }

      const res = await fetch('/api/candidates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidates: candidatesPayload }),
      });

      const data = await res.json();
      if (data.success && data.candidates) {
        setBulkResults(data.candidates);
        onBulkImportSuccess(data.candidates);
        showToast(`Successfully created ${data.candidates.length} candidate assessment links`, 'success');
      } else {
        showToast(data.error || 'Bulk import failed', 'error');
      }
    } catch {
      showToast('Error processing bulk upload', 'error');
    } finally {
      setImporting(false);
    }
  };

  const handleExportBatchCsv = () => {
    if (!bulkResults) return;
    const header = 'Name,Role,Branch,Track,Phone,TestURL\n';
    const rows = bulkResults
      .map(
        (c) =>
          `"${c.fullName}","${c.targetRole}","${c.branchName}","${c.testTrack}","${c.phone || ''}","${getTestUrl(c.token)}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `suhara_batch_test_links_${Date.now()}.csv`;
    a.click();
    showToast('Downloaded CSV roster', 'success');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-import-title"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
    >
      <div className="duo-card max-w-2xl w-full p-5 sm:p-6 relative max-h-[90vh] overflow-y-auto bg-white">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 w-8 h-8 rounded-full border border-slate-200 hover:border-slate-300 text-slate-400 hover:text-slate-700 flex items-center justify-center transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mb-4 pr-8">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mb-2.5">
            <Upload className="w-4 h-4" />
          </div>
          <h2 id="bulk-import-title" className="text-base font-bold text-slate-800 tracking-tight">
            Add Multiple Candidates (Excel / CSV)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Import a CSV file or paste rows from Excel to create candidate test links at once.
          </p>
        </div>

        {!bulkResults ? (
          <div className="space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-end gap-2.5">
              <div className="flex-1">
                <label className="input-label">Default Exam / Track (when 4th column omitted)</label>
                <select
                  value={defaultTrack}
                  onChange={(e) => setDefaultTrack(e.target.value)}
                  className="w-full px-3 h-9 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:border-emerald-500 cursor-pointer"
                >
                  <option value="DULSCO_L2">DULSCO English Level 2 (Auto QB1 / QB2 · 50 Marks)</option>
                  <option value="DULSCO_L2_QB1">DULSCO English Level 2 · Bank 1 (QB1)</option>
                  <option value="DULSCO_L2_QB2">DULSCO English Level 2 · Bank 2 (QB2)</option>
                  <option value="GENERAL">General Workplace English (100 Marks)</option>
                  <option value="HOSPITALITY">Hospitality &amp; Tourism</option>
                  <option value="INDUSTRIAL">Construction &amp; Industry</option>
                  <option value="HEALTHCARE">Healthcare &amp; Caregiving</option>
                  <option value="DRIVING">Transport &amp; Driving</option>
                  <option value="AGRICULTURE">Agriculture &amp; Farming</option>
                </select>
              </div>

              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="duo-btn duo-btn-outline h-9 px-3 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Choose CSV File</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1 font-mono">
                Format: Name, Role, Phone, Track (DULSCO_L2 / QB1 / QB2 / GENERAL / HOSPITALITY / INDUSTRIAL / HEALTHCARE / DRIVING / AGRICULTURE)
              </label>
              <textarea
                rows={6}
                value={bulkCsvText}
                onChange={(e) => setBulkCsvText(e.target.value)}
                placeholder={`Amal Perera, Warehouse Loader, +94771234567, DULSCO_L2\nSunil Silva, Cleaner, +94772345678, DULSCO_L2_QB1\nNirosha Fernando, Sales Assistant, +94779876543, GENERAL`}
                className="duo-input w-full p-3 text-xs font-mono text-slate-800 font-medium leading-relaxed resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="duo-btn duo-btn-outline h-8.5 px-3 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleProcessImport}
                disabled={importing}
                className="duo-btn duo-btn-green h-8.5 px-4 text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                {importing ? 'Processing...' : 'Create Test Links'}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-800">
              <span className="font-semibold">
                Created {bulkResults.length} candidate test link(s)
              </span>
              <button
                type="button"
                onClick={handleExportBatchCsv}
                className="duo-btn duo-btn-outline h-7 px-2.5 bg-white text-xs flex items-center gap-1.5 font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download CSV</span>
              </button>
            </div>

            <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-2xl text-xs">
              {bulkResults.map((c) => (
                <div key={c.id} className="p-3 flex items-center justify-between gap-3 hover:bg-slate-50">
                  <div>
                    <div className="font-semibold text-slate-800">{c.fullName}</div>
                    <div className="text-[11px] text-slate-500 font-normal">
                      {c.targetRole} • {formatTrackLabel(c.testTrack)}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {c.phone && (
                      <a
                        href={`https://api.whatsapp.com/send?phone=${encodeURIComponent(
                          c.phone.replace(/[^0-9]/g, '')
                        )}&text=${encodeURIComponent(
                          `Hello ${c.fullName}, please complete your ${formatTrackLabel(c.testTrack)} assessment for Suhara Foreign Employment Agency using this link:\n${getTestUrl(
                            c.token
                          )}`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="duo-btn duo-btn-green h-7 px-2.5 text-[11px] flex items-center gap-1"
                      >
                        <Share2 className="w-3 h-3" />
                        <span>WhatsApp</span>
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => {
                  setBulkResults(null);
                  setBulkCsvText('');
                  onClose();
                }}
                className="duo-btn duo-btn-green h-8.5 px-4 text-xs font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
