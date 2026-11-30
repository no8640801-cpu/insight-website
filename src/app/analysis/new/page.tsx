
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUp,
  BarChart3,
  BrainCircuit,
  Check,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  FileText,
  Globe2,
  Languages,
  Loader2,
  Paperclip,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import { T, useLang } from "@/lib/i18n";
import { SiteControls } from "@/lib/theme";

const analysisOptions = [
  {
    id: "data_analysis",
    title: "Business Analysis",
    titleAr: "تحليل الأعمال",
    description: "Analyze your business data to uncover patterns, trends and insights.",
    descriptionAr: "حلّل بيانات أعمالك لاكتشاف الأنماط والاتجاهات والرؤى.",
    icon: BarChart3,
  },
  {
    id: "competitors_analysis_and_market_research",
    title: "Competitors Analysis & Market Research",
    titleAr: "تحليل المنافسين وأبحاث السوق",
    description: "Understand your market, competitors, strengths and weaknesses.",
    descriptionAr: "افهم سوقك ومنافسيك ونقاط القوة والضعف.",
    icon: Globe2,
  },
  {
    id: "action_plan",
    title: "Action Plan",
    titleAr: "خطة العمل",
    description: "Get a clear, actionable plan to improve and grow your business.",
    descriptionAr: "احصل على خطة واضحة وقابلة للتنفيذ لتحسين أعمالك وتنميتها.",
    icon: ClipboardCheck,
  },
];

const languageOptions = [
  {
    id: "en",
    title: "English Report",
    description: "Receive your report written in English.",
  },
  {
    id: "ar",
    title: "التقرير بالعربية (Arabic Report)",
    description: "Receive your report written in Arabic.",
  },
] as const;

type ReportLanguage = (typeof languageOptions)[number]["id"];

const MAX_FILE_SIZE = 20 * 1024 * 1024;

const ALLOWED_EXTENSIONS = [".csv", ".xls", ".xlsx"];

export default function NewAnalysisPage() {
  const { t } = useLang();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedAnalyses, setSelectedAnalyses] = useState<string[]>([]);
  const [instructions, setInstructions] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [reportLanguage, setReportLanguage] = useState<ReportLanguage>("en");

  const [plan, setPlan] = useState<"standard" | "pro">("standard");
  const [loadingPlan, setLoadingPlan] = useState(true);

  const [showReview, setShowReview] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [submittedJobId, setSubmittedJobId] = useState("");

  useEffect(() => {
    async function loadPlan() {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        window.location.href = "/login";
        return;
      }

      const { data } = await supabase
        .from("account_plans")
        .select("plan")
        .eq("user_id", user.id)
        .single();

      if (data?.plan === "pro") {
        setPlan("pro");
      }

      setLoadingPlan(false);
    }

    loadPlan();
  }, []);

  function toggleAnalysis(id: string) {
    setSelectedAnalyses((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  function handleFiles(selectedFiles: FileList | null) {
    if (!selectedFiles) return;

    setError("");

    const incomingFiles = Array.from(selectedFiles);
    const validFiles: File[] = [];

    for (const file of incomingFiles) {
      const extension = file.name
        .toLowerCase()
        .slice(file.name.lastIndexOf("."));

      if (!ALLOWED_EXTENSIONS.includes(extension)) {
        setError(
          `${file.name}: ${t(
            "Only CSV, XLS and XLSX files are allowed.",
            "يُسمح فقط بملفات CSV وXLS وXLSX."
          )}`
        );
        continue;
      }

      if (file.size > MAX_FILE_SIZE) {
        setError(
          `${file.name}: ${t(
            "File size must not exceed 20 MB.",
            "يجب ألا يتجاوز حجم الملف 20 ميغابايت."
          )}`
        );
        continue;
      }

      validFiles.push(file);
    }

    setFiles((current) => {
      const combined = [...current];

      for (const file of validFiles) {
        const alreadyAdded = combined.some(
          (existing) =>
            existing.name === file.name &&
            existing.size === file.size &&
            existing.lastModified === file.lastModified
        );

        if (!alreadyAdded) combined.push(file);
      }

      return combined;
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function removeFile(index: number) {
    setFiles((current) => current.filter((_, i) => i !== index));
  }

  
  function handleReview() {
    setError("");
    setSuccess("");

    if (selectedAnalyses.length === 0) {
      setError(t("Please select at least one analysis type.", "يرجى اختيار نوع تحليل واحد على الأقل."));
      setShowReview(false);
      return;
    }

    if (!instructions.trim()) {
      setError(t("Please describe what you want us to analyze.", "يرجى وصف ما تريد منا تحليله."));
      setShowReview(false);
      return;
    }

    setShowReview(true);
  }

  async function handleSubmit() {
    setError("");
    setSuccess("");

    if (selectedAnalyses.length === 0) {
      setError(t("Please select at least one analysis type.", "يرجى اختيار نوع تحليل واحد على الأقل."));
      return;
    }

    if (!instructions.trim()) {
      setError(t("Please describe what you want us to analyze.", "يرجى وصف ما تريد منا تحليله."));
      return;
    }

    setSubmitting(true);

    try {
      const formData = new FormData();

      formData.append(
        "analysis_types",
        JSON.stringify(selectedAnalyses)
      );

      formData.append("instructions", instructions.trim());
      formData.append("report_language", reportLanguage);

      files.forEach((file) => {
        formData.append("files", file);
      });

      const response = await fetch("/api/analysis", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || t("Failed to submit your request.", "تعذر إرسال طلبك.")
        );
      }

      setSuccess(result.message);
      setSubmittedJobId(result.job_id);

      setSelectedAnalyses([]);
      setInstructions("");
      setFiles([]);
      setShowReview(false);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t("Something went wrong. Please try again.", "حدث خطأ ما. يرجى المحاولة مرة أخرى.")
      );
    } finally {
      setSubmitting(false);
    }
  }


  const selectedNames = analysisOptions
    .filter((item) => selectedAnalyses.includes(item.id))
    .map((item) => t(item.title, item.titleAr));

  return (
    <main className="analysis-page">
      <header className="analysis-topbar">
        <Link href="/dashboard" className="analysis-brand">
          <span className="analysis-brand-icon">
            <BarChart3 size={22} />
          </span>

          <span>
            <strong>INSIGHT.</strong>
            <small><T en="BUSINESS INTELLIGENCE" ar="ذكاء الأعمال" /></small>
          </span>
        </Link>

        <div className="analysis-topbar-actions">
          <SiteControls />

          <Link href="/dashboard" className="analysis-back">
            <ArrowLeft size={16} />
            <T en="Back to Dashboard" ar="العودة إلى لوحة التحكم" />
          </Link>
        </div>
      </header>

      <div className="analysis-content">
        <div className="analysis-intro">
          <div className="analysis-eyebrow">
            <Sparkles size={14} />
            <T en="INTELLIGENT BUSINESS ANALYSIS" ar="تحليل الأعمال الذكي" />
          </div>

          <h1>
            <T en="Turn your data into" ar="حوّل بياناتك إلى" />
            <span> <T en="meaningful insights." ar="رؤى ذات قيمة." /></span>
          </h1>

          <p>
            <T
              en="Choose your analysis, upload your business data, and tell us what you want to discover."
              ar="اختر التحليل، وارفع بيانات أعمالك، وأخبرنا بما تريد اكتشافه."
            />
          </p>
        </div>

        <section className="analysis-plan-bar">
          <div className="analysis-plan-info">
            <div className="analysis-plan-icon">
              {plan === "pro" ? (
                <Sparkles size={20} />
              ) : (
                <ShieldCheck size={20} />
              )}
            </div>

            <div>
              <span className="analysis-small-label">
                <T en="YOUR CURRENT PLAN" ar="باقتك الحالية" />
              </span>

              <strong>
                {loadingPlan
                  ? <T en="Loading..." ar="جارٍ التحميل..." />
                  : plan === "pro"
                    ? <T en="Pro Package" ar="باقة Pro" />
                    : <T en="Standard Package" ar="باقة Standard" />}
              </strong>
            </div>
          </div>

          {plan === "pro" ? (
            <span className="analysis-plan-status pro-status">
              <CheckCircle2 size={15} />
              <T en="Pro Active" ar="Pro مفعّلة" />
            </span>
          ) : (
            <Link href="/dashboard" className="analysis-upgrade-link">
              <T en="Explore Pro" ar="استكشف Pro" /> <ArrowUp size={14} />
            </Link>
          )}
        </section>

        <section className="analysis-section">
          <div className="analysis-section-heading">
            <div>
              <span className="analysis-step"><T en="01 / ANALYSIS TYPE" ar="01 / نوع التحليل" /></span>
              <h2><T en="What would you like to analyze?" ar="ماذا تريد أن تحلل؟" /></h2>
              <p><T en="Select one or more analysis services." ar="اختر خدمة تحليل واحدة أو أكثر." /></p>
            </div>

            <span className="analysis-selected-count">
              <T en={`${selectedAnalyses.length} Selected`} ar={`${selectedAnalyses.length} محدد`} />
            </span>
          </div>

          <div className="analysis-options-grid">
            {analysisOptions.map((option) => {
              const Icon = option.icon;
              const selected = selectedAnalyses.includes(option.id);

              return (
                <button
                  type="button"
                  key={option.id}
                  className={`analysis-option ${selected ? "selected" : ""}`}
                  onClick={() => toggleAnalysis(option.id)}
                >
                  <span className="analysis-option-icon">
                    <Icon size={21} />
                  </span>

                  <span className="analysis-option-copy">
                    <strong><T en={option.title} ar={option.titleAr} /></strong>
                    <small><T en={option.description} ar={option.descriptionAr} /></small>
                  </span>

                  <span className="analysis-checkbox">
                    {selected && <Check size={15} />}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="analysis-section">
          <div className="analysis-section-heading">
            <div>
              <span className="analysis-step"><T en="02 / YOUR DATA" ar="02 / بياناتك" /></span>
              <h2><T en="Upload your business files" ar="ارفع ملفات أعمالك" /></h2>
              <p><T en="Attach the files you want us to use in your analysis." ar="أرفق الملفات التي تريد أن نستخدمها في تحليلك." /></p>
            </div>
          </div>

          <button
            type="button"
            className="analysis-upload-area"
            onClick={() => fileInputRef.current?.click()}
          >
            <span className="analysis-upload-icon">
              <Paperclip size={22} />
            </span>

            <strong><T en="Click to upload your files" ar="انقر لرفع ملفاتك" /></strong>
            <span><T en="CSV, XLS or XLSX · Maximum 20 MB per file" ar="CSV أو XLS أو XLSX · الحد الأقصى 20 ميغابايت لكل ملف" /></span>

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xls,.xlsx"
              multiple
              hidden
              onChange={(e) => handleFiles(e.target.files)}
            />
          </button>

          {files.length > 0 && (
            <div className="analysis-file-list">
              {files.map((file, index) => (
                <div className="analysis-file-item" key={`${file.name}-${index}`}>
                  <FileSpreadsheet size={20} />

                  <div className="analysis-file-info">
                    <strong>{file.name}</strong>
                    <small>
                      {(file.size / (1024 * 1024)).toFixed(2)} MB
                    </small>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFile(index)}
                    aria-label={`${t("Remove", "إزالة")} ${file.name}`}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="analysis-section">
          <div className="analysis-section-heading">
            <div>
              <span className="analysis-step">03 / REPORT LANGUAGE</span>
              <h2>Choose your report language</h2>
              <p>This applies to every analysis you selected.</p>
            </div>
          </div>

          <div className="analysis-options-grid">
            {languageOptions.map((option) => {
              const selected = reportLanguage === option.id;

              return (
                <button
                  type="button"
                  key={option.id}
                  className={`analysis-option ${selected ? "selected" : ""}`}
                  onClick={() => setReportLanguage(option.id)}
                  aria-pressed={selected}
                >
                  <span className="analysis-option-icon">
                    <Languages size={21} />
                  </span>

                  <span className="analysis-option-copy">
                    <strong>{option.title}</strong>
                    <small>{option.description}</small>
                  </span>

                  <span className="analysis-checkbox">
                    {selected && <Check size={15} />}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="analysis-section">
          <div className="analysis-section-heading">
            <div>
              <span className="analysis-step"><T en="04 / INSTRUCTIONS" ar="04 / التعليمات" /></span>
              <h2><T en="Tell us what you need" ar="أخبرنا بما تحتاجه" /></h2>
              <p>
                <T
                  en="Describe your goals, questions and any specific requirements for the analysis."
                  ar="صف أهدافك وأسئلتك وأي متطلبات محددة للتحليل."
                />
              </p>
            </div>
          </div>

          <div className="analysis-chat-box">
            <div className="analysis-chat-heading">
              <span className="analysis-chat-avatar">
                <BrainCircuit size={19} />
              </span>

              <div>
                <strong><T en="Analysis Instructions" ar="تعليمات التحليل" /></strong>
                <small><T en="Give us as much context as possible." ar="زوّدنا بأكبر قدر ممكن من السياق." /></small>
              </div>
            </div>

            <textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder={t(
                "For example: Analyze our sales performance over the last 12 months, identify our most profitable products, compare monthly trends, and suggest ways to increase revenue...",
                "مثال: حلّل أداء مبيعاتنا خلال آخر 12 شهرًا، وحدد أكثر منتجاتنا ربحية، وقارن الاتجاهات الشهرية، واقترح طرقًا لزيادة الإيرادات..."
              )}
              rows={6}
            />

            <div className="analysis-chat-footer">
              <span>
                <FileText size={14} />
                <T en="Your instructions will be attached to this request." ar="ستُرفق تعليماتك بهذا الطلب." />
              </span>

              <span><T en={`${instructions.length} characters`} ar={`${instructions.length} حرفًا`} /></span>
            </div>
          </div>
        </section>

        {error && (
          <div className="analysis-error">
            <X size={17} />
            {error}
          </div>
        )}
        {success && (
  <div className="analysis-success">
    <CheckCircle2 size={19} />

    <div>
      <strong>{success}</strong>

      <p><T en="Your request ID:" ar="رقم طلبك:" /> {submittedJobId}</p>

      <Link href="/dashboard">
        <T en="Go to Dashboard →" ar="← الانتقال إلى لوحة التحكم" />
      </Link>
    </div>
  </div>
)}
        <div className="analysis-submit-area">
          <div>
            <strong><T en="Your analysis request" ar="طلب التحليل الخاص بك" /></strong>
            <span>
              <T
                en={`${selectedAnalyses.length} analysis types · ${files.length} files`}
                ar={`${selectedAnalyses.length} أنواع تحليل · ${files.length} ملفات`}
              />
            </span>
          </div>

          <button
            type="button"
            className="analysis-submit-button"
            onClick={handleReview}
            disabled={loadingPlan}
          >
            <T en="Review Request" ar="مراجعة الطلب" />
            <ArrowUp size={18} />
          </button>
        </div>

        {showReview && (
          <div className="analysis-review-panel">
            <div className="analysis-review-heading">
              <div>
                <span className="analysis-step"><T en="REQUEST PREVIEW" ar="معاينة الطلب" /></span>
                <h2><T en="Review your analysis" ar="راجع تحليلك" /></h2>
              </div>

              <button
                type="button"
                onClick={() => setShowReview(false)}
                aria-label={t("Close preview", "إغلاق المعاينة")}
              >
                <X size={19} />
              </button>
            </div>

            <p><strong><T en="Plan:" ar="الباقة:" /></strong> {plan.toUpperCase()}</p>
            <p><strong><T en="Analysis:" ar="التحليل:" /></strong> {selectedNames.join(", ")}</p>
            <p><strong><T en="Files:" ar="الملفات:" /></strong> {files.length}</p>
            <p>
              <strong>Report language:</strong>{" "}
              {reportLanguage === "ar" ? "Arabic" : "English"}
            </p>

            <div className="analysis-review-instructions">
              <strong><T en="Your instructions" ar="تعليماتك" /></strong>
              <p>{instructions}</p>
            </div>

            
<div className="analysis-review-note">
  <T en="Your request is ready to be saved to your account." ar="طلبك جاهز للحفظ في حسابك." />
</div>

<button
  type="button"
  className="analysis-submit-button analysis-confirm-button"
  onClick={handleSubmit}
  disabled={submitting}
>
  {submitting ? (
    <>
      <Loader2 size={17} className="animate-spin" />
      <T en="Submitting Request..." ar="جارٍ إرسال الطلب..." />
    </>
  ) : (
    <>
      <T en="Submit Analysis Request" ar="إرسال طلب التحليل" />
      <ArrowUp size={18} />
    </>
  )}
</button>

          </div>
        )}
      </div>
    </main>
  );
}
