'use client';

import React, { useState } from 'react';
import {
  CandidateRecord,
  CandidateStatus,
  CEFRLevel
} from '@/types/assessment';
import {
  X,
  Award,
  Clock,
  ShieldAlert,
  Share2,
  Printer,
  ExternalLink,
  MessageSquare,
  Save,
  CheckCircle2,
  FileText,
  UserCheck,
  Building2,
  Phone,
  Mic,
  AlertCircle
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { DEFAULT_AGENCY_CONFIG } from '@/utils/agencyConfig';
import { EuropeanDossierModal } from './EuropeanDossierModal';
import { CandidateVoicePlayer } from './CandidateVoicePlayer';
import { computeSkillBreakdown } from '@/lib/scoring';
import { formatTrackLabel } from '@/lib/questions-dulsco';

interface CandidateDetailModalProps {
  candidate: CandidateRecord | null;
  onClose: () => void;
  onUpdateCandidate: (updated: CandidateRecord) => void;
}

export function CandidateDetailModal({
  candidate,
  onClose,
  onUpdateCandidate,
}: CandidateDetailModalProps) {
  const { showToast } = useToast();

  const [notes, setNotes] = useState(candidate?.staffNotes || '');
  const [savingNotes, setSavingNotes] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<CandidateStatus>(
    candidate?.status || 'PENDING'
  );
  const [selectedWaTemplate, setSelectedWaTemplate] = useState('invite');
  const [showDossierModal, setShowDossierModal] = useState(false);

  if (!candidate) return null;

  const att = candidate.attempt;
  const skillSummary = computeSkillBreakdown(att);
  const isCompleted = candidate.status === 'COMPLETED' || !!att;

  const getTestUrl = (token: string) => {
    if (typeof window !== 'undefined') {
      return `${window.location.origin}/t/${token}`;
    }
    return `/t/${token}`;
  };

  const handleSaveNotesAndStatus = async () => {
    setSavingNotes(true);
    try {
      const res = await fetch(`/api/candidates/${candidate.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: selectedStatus,
          staffNotes: notes,
        }),
      });

      const data = await res.json();
      if (data.success && data.candidate) {
        onUpdateCandidate(data.candidate);
        showToast('Staff notes and status updated successfully', 'success');
      } else {
        showToast(data.error || 'Failed to save updates', 'error');
      }
    } catch {
      showToast('Error saving updates to database', 'error');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleSendWhatsApp = () => {
    if (!candidate.phone) {
      showToast('No phone number registered for this candidate', 'error');
      return;
    }

    const cleanPhone = candidate.phone.replace(/[^0-9]/g, '');
    let message = '';

    if (selectedWaTemplate === 'pass') {
      message = `Congratulations ${candidate.fullName}! You have successfully completed the Suhara Foreign Employment Agency English Proficiency Assessment for the position of ${candidate.targetRole}.\n\nYour CEFR Level: ${att?.cefrLevel || 'B2'}\nScore: ${att?.scorePercentage || 0}%\n\nYou are invited to our Kurunegala office for European employer interview pre-screening. Please bring your original passport and CV.\n\nSuhara Foreign Employment Agency (L.L. 2185)\nHotline: ${DEFAULT_AGENCY_CONFIG.hotline}`;
    } else if (selectedWaTemplate === 'retest') {
      message = `Hello ${candidate.fullName}, thank you for taking the Suhara Foreign Employment Agency English Assessment. To qualify for European deployment, we recommend retaking the assessment.\n\nPlease click here for your re-test session:\n${getTestUrl(candidate.token)}\n\nEnsure 20 uninterrupted minutes.`;
    } else {
      message = `Hello ${candidate.fullName}, please complete your English Proficiency Assessment for Suhara Foreign Employment Agency for the position of ${candidate.targetRole}.\n\nYour Unique Test Link:\n${getTestUrl(candidate.token)}\n\nPlease ensure you have 20 uninterrupted minutes.`;
    }

    const url = `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
    showToast('Launched WhatsApp dispatch', 'info');
  };

  const renderCefrBadge = (level?: CEFRLevel) => {
    switch (level) {
      case 'C1':
      case 'C2':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200 uppercase tracking-wider font-mono">
            {level} • Fluent Master
          </span>
        );
      case 'B2':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase tracking-wider font-mono">
            B2 • Client-Ready
          </span>
        );
      case 'B1':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 uppercase tracking-wider font-mono">
            B1 • Intermediate
          </span>
        );
      case 'A2':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 uppercase tracking-wider font-mono">
            A2 • Elementary
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-50 text-slate-600 border border-slate-200 uppercase tracking-wider font-mono">
            {level || 'A1'} • Basic
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="duo-card max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 sm:p-8 relative my-auto bg-white">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-5 top-5 w-8 h-8 rounded-full border border-slate-200 hover:border-slate-300 text-slate-400 hover:text-slate-700 flex items-center justify-center transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Agency Header & Candidate Identity */}
        <div className="border-b border-slate-200 pb-5 mb-6">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-blue-700 font-semibold bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md">
              Suhara Agency · L.L. 2185
            </span>
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
              Kurunegala Head Office • {formatTrackLabel(candidate.testTrack)}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">
            {candidate.fullName}
          </h2>
          <div className="flex items-center gap-3 text-xs text-slate-500 mt-1 font-medium">
            <span className="text-slate-700 font-semibold">{candidate.targetRole}</span>
            {candidate.phone && <span>• Phone: {candidate.phone}</span>}
          </div>
        </div>

        {/* Assessment Score Summary Card */}
        {att ? (
          <div className="duo-card p-5 mb-6 space-y-4 bg-slate-50 border border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs text-slate-500 font-semibold mb-1">
                  Assigned CEFR Proficiency Level:
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-3xl font-bold text-slate-800 font-mono">
                    {att.cefrLevel}
                  </span>
                  {renderCefrBadge(att.cefrLevel)}
                </div>
              </div>

              <div className="sm:text-right">
                <div className="text-xs text-slate-500 font-semibold mb-1">
                  {att.dulscoMeta ? `DULSCO Level 2 (${att.dulscoMeta.bank})` : 'Standardized Exam Score:'}
                </div>
                <div className="text-3xl font-mono font-bold text-emerald-600">
                  {att.earnedMarks ?? att.scorePercentage}{' '}
                  <span className="text-lg text-slate-500 font-medium">/ {att.totalMarks ?? 100}</span>
                </div>
                <div className="text-xs text-slate-400 font-mono font-medium">
                  {att.correctCount} / {att.totalQuestions} questions correct ({att.scorePercentage}%)
                  {att.dulscoMeta && (
                    <span className={`ml-2 font-bold ${att.dulscoMeta.passedLevel2 ? 'text-emerald-600' : 'text-amber-600'}`}>
                      · {att.dulscoMeta.passedLevel2 ? 'Level 2 Pass' : 'Level 1'}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Workplace Readiness Verdict */}
            <div className="pt-3 border-t border-slate-200">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Workplace Readiness Verdict
              </div>
              <p className="text-xs text-slate-800 leading-relaxed font-medium">
                {att.workplaceReadiness}
              </p>
            </div>
          </div>
        ) : (
          <div className="duo-card bg-amber-50 border border-amber-200 text-amber-800 p-4 mb-6 text-xs">
            <div className="font-bold mb-1">Assessment Pending</div>
            <p className="font-medium">This candidate has not completed their assessment session yet. Test link: <span className="font-mono text-slate-800">{getTestUrl(candidate.token)}</span></p>
          </div>
        )}

        {/* 4-Section Standardized Competency Breakdown */}
        {att && (
          <div className="space-y-3 mb-6">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono">
                {att.dulscoMeta
                  ? `DULSCO Level 2 (${att.dulscoMeta.bank}) Breakdown (${skillSummary.totalMarks} Marks)`
                  : 'Standardized Competency Breakdown (100 Marks)'}
              </h3>
              <span className="text-[10px] font-mono text-slate-400 font-semibold">
                {att.dulscoMeta ? 'Auto-Graded Marks' : '25 Marks Per Part'}
              </span>
            </div>

            <div className="space-y-2.5">
              {skillSummary.skills.map((sk, i) => {
                const barColors = ['bg-emerald-600', 'bg-blue-600', 'bg-amber-600', 'bg-purple-600'];
                const textColors = ['text-emerald-600', 'text-blue-600', 'text-amber-600', 'text-purple-600'];
                return (
                  <div key={sk.key}>
                    <div className="flex justify-between text-xs mb-1 font-semibold">
                      <span className="text-slate-700">Part {i + 1}: {sk.label}</span>
                      <span className={`font-mono font-bold ${textColors[i % textColors.length]}`}>
                        {sk.earned} / {sk.max} Marks ({sk.pct}%)
                      </span>
                    </div>
                    <div className="h-2 bg-slate-200 rounded-full overflow-hidden border border-slate-200">
                      <div
                        className={`h-full rounded-full transition-all ${barColors[i % barColors.length]}`}
                        style={{ width: `${sk.pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Optional Writing Sample */}
        {att?.writingResponse?.text && (
          <div className="duo-card p-4 mb-6 bg-sky-50/50 border border-sky-200 rounded-2xl space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-sky-900 uppercase tracking-wider font-mono">
                <FileText className="w-3.5 h-3.5 text-sky-700" />
                <span>Optional Writing Sample</span>
              </div>
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-white border border-sky-200 text-sky-700">
                {att.writingResponse.wordCount} words
              </span>
            </div>
            <div className="text-xs font-semibold text-slate-600">{att.writingResponse.topic}</div>
            <p className="text-xs text-slate-800 bg-white border border-sky-100 rounded-xl p-3 whitespace-pre-wrap leading-relaxed">
              {att.writingResponse.text}
            </p>
          </div>
        )}

        {/* Examiner Candidate Remarks & Diagnostic Feedback */}
        {att?.candidateRemarks && (
          <div className="duo-card p-4 mb-6 bg-blue-50/60 border border-blue-200 rounded-2xl">
            <div className="flex items-center gap-1.5 text-xs font-bold text-blue-900 uppercase tracking-wider mb-1.5 font-mono">
              <FileText className="w-3.5 h-3.5 text-blue-700" />
              <span>Standardized Examiner Evaluation Remarks</span>
            </div>
            <p className="text-xs text-blue-950 font-medium leading-relaxed">
              {att.candidateRemarks}
            </p>
          </div>
        )}

        {/* Diagnostic Strengths & Focus Areas */}
        {att && (att.strengths?.length || att.weaknesses?.length) ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
            {att.strengths && att.strengths.length > 0 && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs space-y-1.5">
                <div className="font-bold text-emerald-800 uppercase tracking-wider text-[10px] flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  <span>Key Demonstrated Strengths</span>
                </div>
                <ul className="list-disc list-inside space-y-1 text-emerald-900 font-medium">
                  {att.strengths.map((str, idx) => (
                    <li key={idx}>{str}</li>
                  ))}
                </ul>
              </div>
            )}

            {att.weaknesses && att.weaknesses.length > 0 && (
              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs space-y-1.5">
                <div className="font-bold text-amber-800 uppercase tracking-wider text-[10px] flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 text-amber-600" />
                  <span>Focus &amp; Pre-Departure Training Areas</span>
                </div>
                <ul className="list-disc list-inside space-y-1 text-amber-900 font-medium">
                  {att.weaknesses.map((w, idx) => (
                    <li key={idx}>{w}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : null}

        {/* Question-by-Question Marks Audit Table */}
        {att?.answers && Object.keys(att.answers).length > 0 && (
          <div className="mb-6">
            <details className="group border border-slate-200 rounded-2xl bg-slate-50/50 p-4">
              <summary className="flex items-center justify-between cursor-pointer font-bold text-xs text-slate-800 list-none select-none">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Question-by-Question Marks Audit ({Object.keys(att.answers).length} Questions)</span>
                </div>
                <span className="text-[11px] text-blue-600 group-open:rotate-180 transition-transform font-mono">
                  ▼
                </span>
              </summary>
              <div className="mt-3.5 space-y-2 max-h-72 overflow-y-auto pr-1">
                {Object.values(att.answers).map((ans, idx) => (
                  <div
                    key={ans.questionId || idx}
                    className={`p-2.5 rounded-xl border text-xs flex items-start justify-between gap-3 ${
                      ans.isCorrect
                        ? 'bg-emerald-50/50 border-emerald-200'
                        : 'bg-rose-50/50 border-rose-200'
                    }`}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="font-mono font-bold text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                          Q{idx + 1}
                        </span>
                        <span className="text-[10px] font-bold text-slate-500 uppercase">
                          {ans.section || 'General'}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          ({ans.cefrTier || 'B1'})
                        </span>
                      </div>
                      <p className="text-slate-800 font-medium line-clamp-2">
                        {ans.prompt || `Question ${idx + 1}`}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`inline-block font-mono font-bold text-xs px-2 py-0.5 rounded-md ${
                          ans.isCorrect
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {ans.isCorrect
                          ? `+${ans.marksAwarded || ans.maxMarks || 4} Marks`
                          : `0 / ${ans.maxMarks || 4} Marks`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </details>
          </div>
        )}

        {/* Anti-Cheat Session Audit */}
        {att && (
          <div className="duo-card p-3.5 mb-6 text-xs text-slate-500 space-y-2 bg-slate-50 border border-slate-200">
            <div className="font-bold text-slate-800 mb-1 uppercase tracking-wider text-[10px]">
              Session Integrity Audit
            </div>
            <div className="flex justify-between font-medium">
              <span className="text-slate-500">Duration:</span>
              <span className="font-mono text-slate-800">
                {Math.round(att.timeSpentSeconds / 60)} minutes ({att.timeSpentSeconds}s)
              </span>
            </div>
            <div className="flex justify-between font-medium">
              <span className="text-slate-500">Tab / Window Switches:</span>
              <span
                className={`font-mono ${
                  att.tabSwitchCount === 0 ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {att.tabSwitchCount} switch(es) detected {att.tabSwitchCount === 0 ? '✓' : '⚠️'}
              </span>
            </div>
            {att.submittedAt && (
              <div className="flex justify-between font-medium">
                <span className="text-slate-500">Submitted Timestamp:</span>
                <span className="font-mono text-slate-800">
                  {new Date(att.submittedAt).toLocaleString()}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Candidate Spoken Voice Response Player */}
        {att?.spokenAudio && (
          <div className="mb-6">
            <CandidateVoicePlayer
              spokenAudio={att.spokenAudio}
              candidateName={candidate.fullName}
              candidateId={candidate.id}
            />
          </div>
        )}

        {/* Staff Internal Notes & Evaluation Status */}
        <div className="duo-card p-4 sm:p-5 mb-6 space-y-3 bg-slate-50 border border-slate-200">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
              <span>Internal Staff Notes &amp; Candidate Status</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Evaluation Status
              </label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value as CandidateStatus)}
                className="duo-input h-9 text-xs font-medium"
              >
                <option value="PENDING">Pending Assessment</option>
                <option value="COMPLETED">Completed</option>
                <option value="SHORTLISTED">Shortlisted for European Interview</option>
                <option value="RETEST">Retest Required</option>
                <option value="REJECTED">Not Ready / Rejected</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                WhatsApp Dispatch Template
              </label>
              <select
                value={selectedWaTemplate}
                onChange={(e) => setSelectedWaTemplate(e.target.value)}
                className="duo-input h-9 text-xs font-medium"
              >
                <option value="invite">Assessment Invitation Link</option>
                <option value="pass">Passed &amp; Kurunegala Interview Invite</option>
                <option value="retest">Retest Request</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Officer Notes (Interview remarks, spoken fluency notes, employer fit):
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Good verbal confidence, suitable for Romania restaurant service role. Ready for sponsor interview."
              className="duo-input w-full p-2.5 text-xs text-slate-800 leading-relaxed resize-none"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              onClick={handleSendWhatsApp}
              className="duo-btn duo-btn-green text-xs py-2 px-3 flex items-center gap-1.5 font-semibold"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Send WhatsApp</span>
            </button>

            <button
              onClick={handleSaveNotesAndStatus}
              disabled={savingNotes}
              className="duo-btn duo-btn-green text-xs py-2 px-4 flex items-center gap-1.5 font-semibold disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingNotes ? 'Saving...' : 'Save Notes & Status'}</span>
            </button>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
          <div className="flex items-center gap-2">
            {isCompleted && (
              <>
                <button
                  type="button"
                  onClick={() => setShowDossierModal(true)}
                  className="duo-btn duo-btn-outline text-xs py-2 px-3 flex items-center gap-1.5 font-semibold text-blue-700 border-blue-200 bg-blue-50/50 hover:bg-blue-50"
                >
                  <span>🇪🇺 European Sponsor Dossier</span>
                </button>

                <a
                  href={`/verify/${candidate.token}`}
                  target="_blank"
                  rel="noreferrer"
                  className="duo-btn duo-btn-outline text-xs py-2 px-3 flex items-center gap-1.5 font-semibold"
                >
                  <Award className="w-3.5 h-3.5 text-amber-500" />
                  <span>Verify Certificate</span>
                </a>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="duo-btn duo-btn-outline text-xs py-2 px-3 flex items-center gap-1.5 font-semibold"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Dossier</span>
            </button>
            <button
              onClick={onClose}
              className="duo-btn duo-btn-outline text-xs py-2 px-4 font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* European Sponsor Dossier Modal with Verification QR */}
      <EuropeanDossierModal
        isOpen={showDossierModal}
        onClose={() => setShowDossierModal(false)}
        candidate={candidate}
      />
    </div>
  );
}
