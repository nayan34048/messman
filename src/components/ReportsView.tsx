import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, FileSpreadsheet, FileText, Printer } from 'lucide-react';
import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';
import { useMess } from '../context/MessContext';
import type { AdjustmentRecord, BazarRecord, DepositRecord, MealRecord } from '../types/mess';
import {
  buildMealRegisterMatrix,
  buildMonthlyReportCsv,
  calculateMonthlyLedger,
  formatDateBn,
  formatMonthYearBn,
  formatShortDateBn,
  formatTakaFromPaisa,
  getNextMonthKey,
  resolveEffectiveDefaultEndDate,
  resolvePreviousMonthAccount,
  toBengaliDigits,
} from '../utils/accounting';

export const ReportsView: React.FC = () => {
  const {
    settings,
    members,
    monthlyAccounts,
    mealOffRanges,
    selectedMonthKey,
    meals: activeMeals,
    bazar: activeBazar,
    deposits: activeDeposits,
    adjustments: activeAdjustments,
    loadMonthBundle,
  } = useMess();

  const [reportMonthKey, setReportMonthKey] = useState<string>(selectedMonthKey);
  const [focusMemberId, setFocusMemberId] = useState<string>('all');
  const [previewExpanded, setPreviewExpanded] = useState(false);
  const [bundle, setBundle] = useState<{
    meals: MealRecord[];
    bazar: BazarRecord[];
    deposits: DepositRecord[];
    adjustments: AdjustmentRecord[];
  }>({
    meals: activeMeals,
    bazar: activeBazar,
    deposits: activeDeposits,
    adjustments: activeAdjustments,
  });
  const [generatingPdf, setGeneratingPdf] = useState(false);

  const reportRef = useRef<HTMLDivElement | null>(null);

  const monthOptions = useMemo(() => {
    const keys = new Set<string>([
      settings.activeMonthKey,
      selectedMonthKey,
      getNextMonthKey(settings.activeMonthKey),
      ...monthlyAccounts.map((a) => a.monthKey),
    ]);
    return Array.from(keys).filter(Boolean).sort((a, b) => b.localeCompare(a));
  }, [settings.activeMonthKey, selectedMonthKey, monthlyAccounts]);

  useEffect(() => {
    if (reportMonthKey === selectedMonthKey) {
      setBundle({
        meals: activeMeals,
        bazar: activeBazar,
        deposits: activeDeposits,
        adjustments: activeAdjustments,
      });
      return;
    }
    let cancelled = false;
    loadMonthBundle(reportMonthKey).then((res) => {
      if (!cancelled) setBundle(res);
    });
    return () => {
      cancelled = true;
    };
  }, [reportMonthKey, selectedMonthKey, activeMeals, activeBazar, activeDeposits, activeAdjustments, loadMonthBundle]);

  const monthAccount = useMemo(
    () => monthlyAccounts.find((a) => a.monthKey === reportMonthKey) ?? null,
    [monthlyAccounts, reportMonthKey]
  );

  const effectiveDefaultEnd = useMemo(
    () => resolveEffectiveDefaultEndDate({ monthlyAccount: monthAccount }),
    [monthAccount]
  );

  const ledger = useMemo(
    () =>
      calculateMonthlyLedger({
        monthKey: reportMonthKey,
        members,
        meals: bundle.meals,
        bazar: bundle.bazar,
        deposits: bundle.deposits,
        adjustments: bundle.adjustments,
        monthlyAccount: monthAccount,
        previousMonthAccount: resolvePreviousMonthAccount(monthlyAccounts, reportMonthKey),
        mealOffRanges,
        defaultOnUpToDate: effectiveDefaultEnd,
      }),
    [reportMonthKey, members, bundle, monthAccount, monthlyAccounts, mealOffRanges, effectiveDefaultEnd]
  );

  const activeMembers = useMemo(
    () => members.filter((m) => ledger.memberSummaries.some((s) => s.memberId === m.uid)),
    [members, ledger.memberSummaries]
  );

  const matrix = useMemo(
    () =>
      buildMealRegisterMatrix(reportMonthKey, activeMembers, bundle.meals, {
        mealOffRanges,
        defaultOnEnabled: Boolean(effectiveDefaultEnd),
        defaultOnUpToDate: effectiveDefaultEnd,
      }),
    [reportMonthKey, activeMembers, bundle.meals, mealOffRanges, effectiveDefaultEnd]
  );

  const focusedSummary = useMemo(
    () => (focusMemberId === 'all' ? null : ledger.memberSummaries.find((s) => s.memberId === focusMemberId) ?? null),
    [focusMemberId, ledger.memberSummaries]
  );

  const handleDownloadCsv = () => {
    const csv = buildMonthlyReportCsv({
      messName: settings.messName,
      monthKey: reportMonthKey,
      ledger,
      members: activeMembers,
      meals: bundle.meals,
      bazar: bundle.bazar,
      deposits: bundle.deposits,
      adjustments: bundle.adjustments,
      mealOffRanges,
      defaultOnUpToDate: effectiveDefaultEnd,
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mess-report-${reportMonthKey}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPdf = async () => {
    if (!reportRef.current) return;
    setGeneratingPdf(true);
    try {
      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        backgroundColor: '#ffffff',
        useCORS: true,
        onclone: (clonedDoc) => {
          clonedDoc.documentElement.classList.remove('dark');
        },
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = pageWidth - 16;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 8;
      pdf.addImage(imgData, 'PNG', 8, position, imgWidth, imgHeight);
      heightLeft -= pageHeight - 16;

      while (heightLeft > 0) {
        position = heightLeft - imgHeight + 8;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 8, position, imgWidth, imgHeight);
        heightLeft -= pageHeight - 16;
      }

      const suffix = focusMemberId === 'all' ? 'full' : focusMemberId;
      pdf.save(`mess-report-${reportMonthKey}-${suffix}.pdf`);
    } finally {
      setGeneratingPdf(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Minimal Export Controls */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 no-print">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">মাসিক রিপোর্ট</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {formatMonthYearBn(reportMonthKey)} · PDF বা CSV ফাইল ডাউনলোড করুন
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="রিপোর্টের মাস নির্বাচন"
            value={reportMonthKey}
            onChange={(e) => setReportMonthKey(e.target.value)}
            className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            {monthOptions.map((mk) => (
              <option key={mk} value={mk}>
                {formatMonthYearBn(mk)}
              </option>
            ))}
          </select>

          <select
            aria-label="সদস্য বিবরণী নির্বাচন"
            value={focusMemberId}
            onChange={(e) => setFocusMemberId(e.target.value)}
            className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            <option value="all">সম্পূর্ণ মেস রিপোর্ট</option>
            {activeMembers.map((m) => (
              <option key={m.uid} value={m.uid}>
                ব্যক্তিগত: {m.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={generatingPdf}
            onClick={handleDownloadPdf}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-semibold flex items-center gap-2 whitespace-nowrap transition-colors"
          >
            <FileText className="w-4 h-4" />
            <span>{generatingPdf ? 'PDF তৈরি হচ্ছে...' : 'PDF ডাউনলোড'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 text-white text-sm font-semibold flex items-center gap-2 whitespace-nowrap transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>CSV ডাউনলোড</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-semibold flex items-center gap-2 whitespace-nowrap transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>প্রিন্ট</span>
          </button>
        </div>
      </section>

      {/* Minimal Quick Summary (3 Numbers Only) */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 no-print">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">মিল রেট</div>
          <div className="text-2xl font-bold font-mono-num text-emerald-700 dark:text-emerald-400 mt-1">
            {formatTakaFromPaisa(ledger.mealRatePaisa, { showDecimals: true })}
          </div>
        </div>
        <div className="bg-sky-50/80 dark:bg-sky-950/35 border border-sky-200 dark:border-sky-800/70 rounded-2xl p-5">
          <div className="text-xs text-sky-900 dark:text-sky-300">নিট জমা (জের + জমা)</div>
          <div className="text-2xl font-bold font-mono-num text-sky-950 dark:text-sky-100 mt-1">
            {formatTakaFromPaisa(ledger.totalNetJomaPaisa, { signed: true })}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">নতুন মাসের জমা</div>
          <div className="text-2xl font-bold font-mono-num text-slate-900 dark:text-slate-100 mt-1">
            {formatTakaFromPaisa(ledger.totalDepositsPaisa)}
          </div>
        </div>
      </section>

      {/* Expand Header for Full Report Preview */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden no-print">
        <button
          type="button"
          data-testid="reports-expand-preview"
          aria-expanded={previewExpanded}
          onClick={() => setPreviewExpanded((p) => !p)}
          className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors"
        >
          <div>
            <div className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
              রিপোর্টের পূর্ণাঙ্গ প্রিভিউ
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              সদস্যভিত্তিক টেবিল, মিল রেজিস্টার ও বাজার-জমার তালিকা দেখুন
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
            <span>{previewExpanded ? 'কম দেখুন' : 'বিস্তারিত দেখুন'}</span>
            {previewExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
        </button>
      </section>

      {/* Printable & PDF-Capturable Report Sheet (kept in offscreen print-ready mount when collapsed) */}
      <div
        className={
          previewExpanded
            ? ''
            : 'fixed left-[-9999px] top-0 w-[960px] pointer-events-none opacity-0 print:static print:w-auto print:pointer-events-auto print:opacity-100'
        }
        aria-hidden={!previewExpanded}
      >
        <div
          ref={reportRef}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 text-slate-900 dark:text-slate-100"
        >
          <div className="border-b border-slate-200 dark:border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
            <div>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{settings.messName}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                মাসিক আর্থিক ও মিল বিবরণী — {formatMonthYearBn(reportMonthKey)} ({ledger.status === 'closed' ? 'ক্লোজড' : 'চলমান'})
              </p>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              তৈরির তারিখ: {formatDateBn(new Date().toISOString().slice(0, 10))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-sm">
            <div className="border border-slate-200 dark:border-slate-800 dark:bg-slate-800/40 rounded-xl p-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">মোট মিল (দুপুর/রাত)</div>
              <div className="font-bold font-mono-num mt-0.5 text-slate-900 dark:text-slate-100">
                {toBengaliDigits(ledger.totalMeals)} ({toBengaliDigits(ledger.totalDayMeals)}/{toBengaliDigits(ledger.totalNightMeals)})
              </div>
            </div>
            <div className="border border-slate-200 dark:border-slate-800 dark:bg-slate-800/40 rounded-xl p-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">মোট বাজার</div>
              <div className="font-bold font-mono-num mt-0.5 text-slate-900 dark:text-slate-100">{formatTakaFromPaisa(ledger.totalBazarPaisa)}</div>
            </div>
            <div className="border border-slate-200 dark:border-slate-800 dark:bg-slate-800/40 rounded-xl p-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">নতুন জমা</div>
              <div className="font-bold font-mono-num mt-0.5 text-slate-900 dark:text-slate-100">{formatTakaFromPaisa(ledger.totalDepositsPaisa)}</div>
            </div>
            <div className="border border-sky-200 dark:border-sky-800/60 bg-sky-50/70 dark:bg-sky-950/30 rounded-xl p-3">
              <div className="text-xs text-sky-800 dark:text-sky-300">নিট জমা (জের+জমা)</div>
              <div className="font-bold font-mono-num mt-0.5 text-sky-900 dark:text-sky-200">{formatTakaFromPaisa(ledger.totalNetJomaPaisa, { signed: true })}</div>
            </div>
            <div className="border border-slate-200 dark:border-slate-800 dark:bg-slate-800/40 rounded-xl p-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">মিল রেট</div>
              <div className="font-bold font-mono-num text-emerald-700 dark:text-emerald-400 mt-0.5">
                {formatTakaFromPaisa(ledger.mealRatePaisa, { showDecimals: true })}
              </div>
            </div>
            <div className="border border-slate-200 dark:border-slate-800 dark:bg-slate-800/40 rounded-xl p-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">মোট অ্যাডজাস্টমেন্ট</div>
              <div className="font-bold font-mono-num mt-0.5 text-slate-900 dark:text-slate-100">
                {formatTakaFromPaisa(ledger.totalAdjustmentsPaisa, { signed: true })}
              </div>
            </div>
          </div>

          {focusedSummary ? (
            <div className="border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/40 dark:bg-emerald-950/30 rounded-xl p-5 space-y-3">
              <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">
                ব্যক্তিগত আর্থিক বিবরণী: {focusedSummary.memberName}
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm text-slate-700 dark:text-slate-300">
                <div>মোট মিল: <strong className="font-mono-num text-slate-900 dark:text-slate-100">{toBengaliDigits(focusedSummary.totalMeals)}</strong> (দুপুর {toBengaliDigits(focusedSummary.dayMeals)}, রাত {toBengaliDigits(focusedSummary.nightMeals)})</div>
                <div>পূর্বের মাসের জের: <strong className="font-mono-num text-slate-900 dark:text-slate-100">{formatTakaFromPaisa(focusedSummary.openingBalancePaisa, { signed: true })}</strong></div>
                <div>নতুন জমা: <strong className="font-mono-num text-slate-900 dark:text-slate-100">{formatTakaFromPaisa(focusedSummary.depositsPaisa)}</strong></div>
                <div>নিট জমা (জের+জমা): <strong className="font-mono-num text-sky-800 dark:text-sky-300">{formatTakaFromPaisa(focusedSummary.netJomaPaisa, { signed: true })}</strong></div>
                <div>বাজার করেছেন: <strong className="font-mono-num text-slate-900 dark:text-slate-100">{formatTakaFromPaisa(focusedSummary.bazarPaisa)}</strong></div>
                <div>মিল খরচ: <strong className="font-mono-num text-slate-900 dark:text-slate-100">{formatTakaFromPaisa(focusedSummary.mealExpensePaisa)}</strong></div>
                <div>সমাপনী ব্যালেন্স: <strong className={`font-mono-num ${focusedSummary.closingBalancePaisa >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>{formatTakaFromPaisa(focusedSummary.closingBalancePaisa, { signed: true })}</strong> ({focusedSummary.closingBalancePaisa >= 0 ? 'টাকা পাওনা' : 'টাকা বাকি'})</div>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">সদস্যভিত্তিক আর্থিক বিবরণী</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm border border-slate-200 dark:border-slate-800">
                  <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
                    <tr>
                      <th className="py-2 px-3 text-left">সদস্য</th>
                      <th className="py-2 px-2 text-right">দুপুর</th>
                      <th className="py-2 px-2 text-right">রাত</th>
                      <th className="py-2 px-2 text-right">মোট মিল</th>
                      <th className="py-2 px-2 text-right">পূর্বের জের</th>
                      <th className="py-2 px-2 text-right">নতুন জমা</th>
                      <th className="py-2 px-2 text-right">নিট জমা</th>
                      <th className="py-2 px-2 text-right">বাজার করেছেন</th>
                      <th className="py-2 px-2 text-right">মিল খরচ</th>
                      <th className="py-2 px-2 text-right">অ্যাডজাস্ট</th>
                      <th className="py-2 px-3 text-right">সমাপনী জের</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                    {ledger.memberSummaries.map((s) => (
                      <tr key={s.memberId}>
                        <td className="py-2 px-3 font-semibold text-slate-900 dark:text-slate-100">{s.memberName}</td>
                        <td className="py-2 px-2 text-right font-mono-num">{toBengaliDigits(s.dayMeals)}</td>
                        <td className="py-2 px-2 text-right font-mono-num">{toBengaliDigits(s.nightMeals)}</td>
                        <td className="py-2 px-2 text-right font-bold font-mono-num text-slate-900 dark:text-slate-100">{toBengaliDigits(s.totalMeals)}</td>
                        <td className="py-2 px-2 text-right font-mono-num">{formatTakaFromPaisa(s.openingBalancePaisa, { signed: true })}</td>
                        <td className="py-2 px-2 text-right font-mono-num">{formatTakaFromPaisa(s.depositsPaisa)}</td>
                        <td className="py-2 px-2 text-right font-semibold font-mono-num text-sky-800 dark:text-sky-300">{formatTakaFromPaisa(s.netJomaPaisa, { signed: true })}</td>
                        <td className="py-2 px-2 text-right font-mono-num">{formatTakaFromPaisa(s.bazarPaisa)}</td>
                        <td className="py-2 px-2 text-right font-mono-num">{formatTakaFromPaisa(s.mealExpensePaisa)}</td>
                        <td className="py-2 px-2 text-right font-mono-num">{formatTakaFromPaisa(s.adjustmentsPaisa, { signed: true })}</td>
                        <td className={`py-2 px-3 text-right font-bold font-mono-num ${s.closingBalancePaisa >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                          {formatTakaFromPaisa(s.closingBalancePaisa, { signed: true })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">মিল নম্বর রেজিস্টার</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border border-slate-200 dark:border-slate-800">
                <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
                  <tr>
                    <th className="py-1.5 px-2.5 text-left">তারিখ</th>
                    {activeMembers.map((m) => (
                      <th key={m.uid} className="py-1.5 px-2 text-center">
                        {m.name}
                      </th>
                    ))}
                    <th className="py-1.5 px-2.5 text-right">দৈনিক মোট</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {matrix
                    .filter((r) => r.dailyTotal > 0)
                    .map((row) => (
                      <tr key={row.date}>
                        <td className="py-1.5 px-2.5 whitespace-nowrap">{formatShortDateBn(row.date)}</td>
                        {activeMembers.map((m) => (
                          <td key={m.uid} className="py-1.5 px-2 text-center font-mono-num">
                            {toBengaliDigits(row.cells[m.uid]?.total ?? 0)}
                          </td>
                        ))}
                        <td className="py-1.5 px-2.5 text-right font-semibold font-mono-num text-slate-900 dark:text-slate-100">
                          {toBengaliDigits(row.dailyTotal)}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 space-y-2">
              <h4 className="font-bold text-slate-900 dark:text-slate-100">বাজার তালিকা ({toBengaliDigits(bundle.bazar.length)}টি)</h4>
              {bundle.bazar.length === 0 ? (
                <p className="text-slate-500 dark:text-slate-400">কোনো বাজার এন্ট্রি নেই।</p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {bundle.bazar.map((b) => (
                    <li key={b.id} className="py-1.5 flex justify-between gap-2">
                      <span>
                        {formatShortDateBn(b.date)} · {b.memberName} ({b.description})
                      </span>
                      <strong className="font-mono-num whitespace-nowrap text-slate-900 dark:text-slate-100">{formatTakaFromPaisa(b.amountPaisa)}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 space-y-2">
              <h4 className="font-bold text-slate-900 dark:text-slate-100">জমা ও অ্যাডজাস্টমেন্ট</h4>
              {bundle.deposits.length === 0 && bundle.adjustments.length === 0 ? (
                <p className="text-slate-500 dark:text-slate-400">কোনো জমা বা অ্যাডজাস্টমেন্ট নেই।</p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {bundle.deposits.map((d) => (
                    <li key={d.id} className="py-1.5 flex justify-between gap-2">
                      <span>
                        {formatShortDateBn(d.date)} · {d.memberName} ({d.note || 'জমা'})
                      </span>
                      <strong className="font-mono-num whitespace-nowrap text-slate-900 dark:text-slate-100">{formatTakaFromPaisa(d.amountPaisa)}</strong>
                    </li>
                  ))}
                  {bundle.adjustments.map((a) => (
                    <li key={a.id} className="py-1.5 flex justify-between gap-2 text-amber-900 dark:text-amber-300">
                      <span>
                        {formatShortDateBn(a.date)} · {a.memberName} ({a.reason})
                      </span>
                      <strong className="font-mono-num whitespace-nowrap">
                        {formatTakaFromPaisa(a.amountPaisa, { signed: true })}
                      </strong>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
