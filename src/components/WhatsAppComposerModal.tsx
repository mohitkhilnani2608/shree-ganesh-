import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageSquare,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ModalPortal } from './ModalPortal';
import type { JobCategory } from '../types';
import {
  WHATSAPP_TEMPLATES,
  generateWhatsAppTemplateMessage,
  hasDialablePhone,
  type WhatsAppTemplateId,
} from '../utils/whatsappTemplates';

export interface WhatsAppRecipientTarget {
  id: string;
  name: string;
  email: string;
  phone: string;
  phoneSource?: 'profile' | 'resume' | 'missing';
  roleOrJobWanted?: string;
  category?: JobCategory;
  initialTemplate?: WhatsAppTemplateId;
}

interface WhatsAppComposerModalProps {
  target: WhatsAppRecipientTarget;
  onClose: () => void;
}

export const WhatsAppComposerModal: React.FC<WhatsAppComposerModalProps> = ({
  target,
  onClose,
}) => {
  const {
    vacancies,
    automationConfig,
    updateAutomationConfig,
    sendWhatsAppViaBossGateway,
    showWebsiteAlert,
  } = useApp();

  const matchingVacancy =
    vacancies.find((v) => v.status === 'Open' && v.category === target.category) ||
    vacancies.find((v) => v.status === 'Open') ||
    vacancies[0];

  const [phone, setPhone] = useState(hasDialablePhone(target.phone) ? target.phone : '+91 ');
  const [selectedTemplate, setSelectedTemplate] = useState<WhatsAppTemplateId>(
    target.initialTemplate || 'terms'
  );
  const [selectedVacancyId, setSelectedVacancyId] = useState(matchingVacancy?.id || '');
  const [interviewDate, setInterviewDate] = useState('Tomorrow');
  const [interviewTime, setInterviewTime] = useState('11:30 AM');
  const [dispatchMode, setDispatchMode] = useState<'n8n_boss_api' | 'device_whatsapp_web'>(
    automationConfig.whatsappDispatchMode || 'n8n_boss_api'
  );
  const [sending, setSending] = useState(false);
  const [dispatchError, setDispatchError] = useState('');
  const [copied, setCopied] = useState(false);
  const [messageText, setMessageText] = useState(() =>
    generateWhatsAppTemplateMessage(target.initialTemplate || 'terms', {
      candidateName: target.name,
      jobRole: target.roleOrJobWanted,
      category: target.category,
      vacancy: matchingVacancy,
      interviewDate: 'Tomorrow',
      interviewTime: '11:30 AM',
    })
  );

  const selectedVacancy = vacancies.find((v) => v.id === selectedVacancyId);

  const applyTemplate = (
    tplId: WhatsAppTemplateId,
    vacOverride = selectedVacancy,
    dateOverride = interviewDate,
    timeOverride = interviewTime
  ) => {
    setSelectedTemplate(tplId);
    setMessageText(
      generateWhatsAppTemplateMessage(tplId, {
        candidateName: target.name,
        jobRole: target.roleOrJobWanted,
        category: target.category,
        vacancy: vacOverride,
        interviewDate: dateOverride,
        interviewTime: timeOverride,
      })
    );
  };

  const handleSendWhatsApp = async () => {
    if (!hasDialablePhone(phone) || sending) return;
    setDispatchError('');
    setSending(true);

    updateAutomationConfig({ whatsappDispatchMode: dispatchMode });
    const result = await sendWhatsAppViaBossGateway({
      candidateId: target.id,
      candidateName: target.name,
      candidateEmail: target.email,
      toPhone: phone,
      messageText,
      category: target.category,
      templateId: selectedTemplate,
      modeOverride: dispatchMode,
    });
    setSending(false);

    if (!result.ok) {
      setDispatchError(result.error || 'Could not send via Boss WhatsApp.');
      return;
    }

    const tplLabel =
      WHATSAPP_TEMPLATES.find((t) => t.id === selectedTemplate)?.shortLabel || 'Custom';
    showWebsiteAlert(
      result.mode === 'n8n_boss_api'
        ? `Sent from Boss WhatsApp (${automationConfig.ownerWhatsApp})!`
        : `Opened Boss Device WhatsApp (${automationConfig.ownerWhatsApp})!`,
      `"${tplLabel}" message dispatched for ${target.name} (${phone}) and logged in Messages.`
    );
    onClose();
  };

  const handleCopyDraft = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(messageText).catch(() => {});
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between bg-[#0F172A] px-6 py-5 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#16A34A] text-white">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold">Send WhatsApp Message — {target.name}</h3>
              <p className="text-xs text-slate-300">
                From Boss Sunil Khilnani ({automationConfig.ownerWhatsApp}) •{' '}
                {target.roleOrJobWanted || target.category || 'Candidate'}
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

        <div className="space-y-4 p-6">
          {/* Sender Lock & Dispatch Mode Selector */}
          <div className="rounded-2xl border border-emerald-200 bg-[#F0FDF4] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#166534]" />
                <span className="text-xs font-bold text-[#166534]">
                  Boss Sender Number: {automationConfig.ownerWhatsApp}
                </span>
              </div>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#166534] ring-1 ring-emerald-200">
                Sunil Khilnani Official Desk
              </span>
            </div>
            <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  setDispatchMode('n8n_boss_api');
                  setDispatchError('');
                }}
                className={`rounded-xl border px-3 py-2 text-left transition-all ${
                  dispatchMode === 'n8n_boss_api'
                    ? 'border-[#166534] bg-[#166534] text-white shadow-xs'
                    : 'border-emerald-200 bg-white text-slate-700 hover:border-emerald-400'
                }`}
              >
                <p className="text-[11px] font-bold">Boss Cloud API via n8n (Recommended)</p>
                <p
                  className={`mt-0.5 text-[10px] ${
                    dispatchMode === 'n8n_boss_api' ? 'text-emerald-100' : 'text-slate-500'
                  }`}
                >
                  Sends strictly from 9370622591 — never uses developer PC WhatsApp
                </p>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDispatchMode('device_whatsapp_web');
                  setDispatchError('');
                }}
                className={`rounded-xl border px-3 py-2 text-left transition-all ${
                  dispatchMode === 'device_whatsapp_web'
                    ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                    : 'border-emerald-200 bg-white text-slate-700 hover:border-slate-400'
                }`}
              >
                <p className="text-[11px] font-bold">Boss Device WhatsApp Web (wa.me)</p>
                <p
                  className={`mt-0.5 text-[10px] ${
                    dispatchMode === 'device_whatsapp_web' ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  Use only on Sunil Khilnani’s phone/PC logged into 9370622591
                </p>
              </button>
            </div>
          </div>
          {/* Recipient Mobile Input */}
          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700">
                Candidate WhatsApp / Mobile Number *
              </label>
              {target.phoneSource === 'resume' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[10px] font-bold text-[#166534]">
                  <Sparkles className="h-3 w-3" />
                  Auto-Extracted From Resume
                </span>
              )}
            </div>
            <div className="relative mt-1.5">
              <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98230 00000"
                className="font-mono-num w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2.5 pl-9 pr-3 text-sm font-semibold text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>
            {!hasDialablePhone(phone) && (
              <p className="mt-1 text-[11px] font-semibold text-amber-700">
                Enter a 10-digit WhatsApp number to send.
              </p>
            )}
          </div>

          {/* 1-Click Message Option Chips */}
          <div>
            <label className="block text-xs font-bold text-slate-700">
              Choose Quick Message Option
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {WHATSAPP_TEMPLATES.map((tpl) => {
                const active = selectedTemplate === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => applyTemplate(tpl.id)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
                      active
                        ? 'border-[#166534] bg-[#DCFCE7] text-[#166534] shadow-xs'
                        : 'border-slate-200 bg-[#F8FAFC] text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {tpl.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Extra Shop/Interview Pickers when Interview Line-Up selected */}
          {selectedTemplate === 'interview' && (
            <div className="grid gap-3 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-600">
                  Pick Job / Client Shop for Line-Up
                </label>
                <select
                  value={selectedVacancyId}
                  onChange={(e) => {
                    const nextVac = vacancies.find((v) => v.id === e.target.value);
                    setSelectedVacancyId(e.target.value);
                    applyTemplate('interview', nextVac, interviewDate, interviewTime);
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                >
                  {vacancies.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.companyName} — {v.title} ({v.location})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600">Date</label>
                <input
                  type="text"
                  value={interviewDate}
                  onChange={(e) => {
                    setInterviewDate(e.target.value);
                    applyTemplate('interview', selectedVacancy, e.target.value, interviewTime);
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600">Time</label>
                <input
                  type="text"
                  value={interviewTime}
                  onChange={(e) => {
                    setInterviewTime(e.target.value);
                    applyTemplate('interview', selectedVacancy, interviewDate, e.target.value);
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                />
              </div>
            </div>
          )}

          {/* Editable WhatsApp Message Preview */}
          <div>
            <label className="block text-xs font-bold text-slate-700">
              WhatsApp Message (You can edit before sending)
            </label>
            <textarea
              rows={7}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs leading-relaxed text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>

          {dispatchError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div className="space-y-1">
                <p className="font-bold">Sender Protection Active — Developer WhatsApp Blocked</p>
                <p className="text-[11px] leading-relaxed">{dispatchError}</p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              Also saves a copy in Boss Messages Inbox
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopyDraft}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy Text'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!hasDialablePhone(phone) || !messageText.trim() || sending}
                onClick={() => void handleSendWhatsApp()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#15803D] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Send className="h-3.5 w-3.5" />
                {sending
                  ? 'Sending from Boss API...'
                  : dispatchMode === 'n8n_boss_api'
                    ? 'Send from 9370622591 (n8n API)'
                    : 'Open on Boss Device (wa.me)'}
                {dispatchMode === 'device_whatsapp_web' && <ExternalLink className="h-3 w-3" />}
              </button>
            </div>
          </div>
        </div>
      </div>
      </div>
    </ModalPortal>
  );
};
