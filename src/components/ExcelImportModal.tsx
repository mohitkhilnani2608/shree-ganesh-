import React, { useState } from 'react';
import { CheckCircle2, Download, FileSpreadsheet, Upload, Users, Building2, X } from 'lucide-react';
import { useApp, type NewClientInput } from '../context/AppContext';
import { ModalPortal } from './ModalPortal';
import type { Participant } from '../types';
import {
  downloadSampleExcelTemplate,
  parseCandidatesExcelFile,
  parseClientsExcelFile,
} from '../utils/excelImport';

interface ExcelImportModalProps {
  initialTarget: 'clients' | 'candidates';
  onClose: () => void;
}

export const ExcelImportModal: React.FC<ExcelImportModalProps> = ({ initialTarget, onClose }) => {
  const { classifyResumeText, importClientsBulk, importCandidatesBulk, showWebsiteAlert } =
    useApp();

  const [target, setTarget] = useState<'clients' | 'candidates'>(initialTarget);
  const [fileName, setFileName] = useState('');
  const [parsedClients, setParsedClients] = useState<NewClientInput[]>([]);
  const [parsedCandidates, setParsedCandidates] = useState<Participant[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isReading, setIsReading] = useState(false);

  const handleFileChange = async (file?: File | null) => {
    if (!file) return;
    setError(null);
    setIsReading(true);
    setFileName(file.name);
    setParsedClients([]);
    setParsedCandidates([]);

    try {
      if (target === 'clients') {
        const rows = await parseClientsExcelFile(file, classifyResumeText);
        if (rows.length === 0) {
          setError('No readable rows found. Make sure your Excel has columns like Name / Shop Name and Phone.');
        }
        setParsedClients(rows);
      } else {
        const rows = await parseCandidatesExcelFile(file, classifyResumeText);
        if (rows.length === 0) {
          setError('No readable rows found. Make sure your Excel has columns like Name, Mobile, or Job Wanted.');
        }
        setParsedCandidates(rows);
      }
    } catch {
      setError('Could not read that file. Please select a valid .xlsx, .xls, or .csv Excel file.');
    } finally {
      setIsReading(false);
    }
  };

  const handleSaveToDb = () => {
    if (target === 'clients' && parsedClients.length > 0) {
      const { added, updated } = importClientsBulk(parsedClients);
      showWebsiteAlert(
        'Client Excel Added!',
        `${added} new clients added and ${updated} existing clients updated from "${fileName}".`
      );
      onClose();
      return;
    }

    if (target === 'candidates' && parsedCandidates.length > 0) {
      const { added, updated } = importCandidatesBulk(parsedCandidates);
      showWebsiteAlert(
        'Candidate Excel Added!',
        `${added} new candidates added and ${updated} existing candidates updated from "${fileName}".`
      );
      onClose();
    }
  };

  const rowCount = target === 'clients' ? parsedClients.length : parsedCandidates.length;

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl">
        {/* Top Header */}
        <div className="flex items-start justify-between border-b border-slate-100 bg-[#0F172A] px-6 py-5 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D9488] text-white">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold">Import Previously Made Excel Sheets</h3>
              <p className="text-xs text-slate-300">
                Works with any old `.xlsx`, `.xls`, or `.csv` file from your office computer.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-white/10 p-1.5 text-white hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          {/* Choose Client DB vs Candidate DB */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setTarget('clients');
                setParsedClients([]);
                setParsedCandidates([]);
                setFileName('');
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold transition-all ${
                target === 'clients'
                  ? 'border-[#2563EB] bg-[#EFF6FF] text-[#2563EB]'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Building2 className="h-4 w-4" />
              Add to Shops &amp; Clients DB
            </button>
            <button
              type="button"
              onClick={() => {
                setTarget('candidates');
                setParsedClients([]);
                setParsedCandidates([]);
                setFileName('');
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold transition-all ${
                target === 'candidates'
                  ? 'border-[#0D9488] bg-[#F0FDFA] text-[#0D9488]'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Users className="h-4 w-4" />
              Add to Candidates DB
            </button>
          </div>

          {/* File Picker */}
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#2563EB]/40 bg-[#F8FAFC] p-6 text-center transition-colors hover:border-[#2563EB] hover:bg-[#EFF6FF]/40">
            <Upload className="h-8 w-8 text-[#2563EB]" />
            <p className="mt-2 text-sm font-bold text-[#0F172A]">
              {isReading
                ? 'Reading your Excel sheet...'
                : fileName
                  ? `Selected: ${fileName}`
                  : `Click here to select your ${
                      target === 'clients' ? 'Clients' : 'Candidates'
                    } Excel file`}
            </p>
            <p className="mt-1 text-xs text-[#475569]">
              Supports `.xlsx`, `.xls`, and `.csv` — columns like Name, Mobile, Address, Shop, Job
              Wanted &amp; Salary are matched automatically.
            </p>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(e) => handleFileChange(e.target.files?.[0])}
              className="hidden"
            />
          </label>

          <div className="flex items-center justify-between rounded-xl bg-[#F8FAFC] px-4 py-2.5 text-xs text-slate-600">
            <span>Need a reference format?</span>
            <button
              type="button"
              onClick={() => downloadSampleExcelTemplate(target)}
              className="inline-flex items-center gap-1.5 font-bold text-[#2563EB] hover:underline"
            >
              <Download className="h-3.5 w-3.5" />
              Download Sample {target === 'clients' ? 'Clients' : 'Candidates'} Excel
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          {/* Live Row Preview */}
          {rowCount > 0 && (
            <div className="space-y-3 rounded-2xl border border-emerald-200 bg-[#DCFCE7]/35 p-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#166534]">
                  <CheckCircle2 className="h-4 w-4" />
                  {rowCount} {target === 'clients' ? 'Client' : 'Candidate'} records ready to add
                </span>
                <span className="text-[11px] font-medium text-slate-600">
                  Previewing first {Math.min(5, rowCount)} rows
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                    <tr>
                      <th className="px-3 py-2">
                        {target === 'clients' ? 'Shop / Company' : 'Candidate Name'}
                      </th>
                      <th className="px-3 py-2">Phone</th>
                      <th className="px-3 py-2">
                        {target === 'clients' ? 'City' : 'Job Wanted'}
                      </th>
                      <th className="px-3 py-2">Auto-Category</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {target === 'clients'
                      ? parsedClients.slice(0, 5).map((c, i) => (
                          <tr key={i}>
                            <td className="px-3 py-2 font-semibold text-slate-900">
                              {c.companyName}
                            </td>
                            <td className="font-mono-num px-3 py-2 text-slate-600">{c.phone}</td>
                            <td className="px-3 py-2 text-slate-600">{c.city}</td>
                            <td className="px-3 py-2 text-[#2563EB]">{c.industry}</td>
                          </tr>
                        ))
                      : parsedCandidates.slice(0, 5).map((p, i) => (
                          <tr key={i}>
                            <td className="px-3 py-2 font-semibold text-slate-900">
                              {p.fullName}
                            </td>
                            <td className="font-mono-num px-3 py-2 text-slate-600">{p.phone}</td>
                            <td className="px-3 py-2 text-slate-700">{p.desiredJobRole}</td>
                            <td className="px-3 py-2 text-[#166534]">{p.category}</td>
                          </tr>
                        ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={rowCount === 0}
              onClick={handleSaveToDb}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#0F766E] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <CheckCircle2 className="h-4 w-4" />
              Save {rowCount > 0 ? `${rowCount} Records ` : ''}to Database
            </button>
          </div>
        </div>
      </div>
      </div>
    </ModalPortal>
  );
};
