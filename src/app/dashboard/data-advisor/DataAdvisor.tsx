"use client";

import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import {
  BarChart3,
  Bot,
  FileDown,
  FileText,
  Loader2,
  Paperclip,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import styles from "./data-advisor.module.css";

type Attachment = { name: string; url: string; lang?: string };
type Message = {
  role: "user" | "bot";
  text: string;
  files?: Attachment[];
  error?: boolean;
};

const STORAGE_KEY = "insight-data-advisor-history";
const SESSION_KEY = "insight-data-advisor-session";
const WELCOME: Message = {
  role: "bot",
  text: "I’m Data Advisor. Upload a report or dataset, then tell me exactly what you want to understand. I can analyze trends, comparisons, data quality, and generate a PDF report when requested.",
};

function extractAttachments(data: Record<string, unknown>): Attachment[] {
  const candidates: unknown[] = [
    data.pdf_files,
    data.pdfFiles,
    data.files,
    data.attachments,
  ];
  const result: Attachment[] = [];

  for (const candidate of candidates) {
    if (!Array.isArray(candidate)) continue;
    for (const item of candidate) {
      if (!item || typeof item !== "object") continue;
      const value = item as Record<string, unknown>;
      const url = value.url || value.download_url || value.downloadUrl;
      const path = value.storage_path || value.pdf_storage_path;
      if (typeof url === "string" && url) {
        result.push({
          name: typeof value.name === "string" ? value.name : "Download report",
          url,
          lang: typeof value.lang === "string" ? value.lang : undefined,
        });
      } else if (typeof path === "string" && path) {
        result.push({
          name: typeof value.name === "string" ? value.name : "Download report",
          url: `/api/data-advisor/file?path=${encodeURIComponent(path)}`,
          lang: typeof value.lang === "string" ? value.lang : undefined,
        });
      }
    }
  }

  const single = data.download_url || data.downloadUrl;
  if (typeof single === "string" && single) {
    result.push({ name: "Download report", url: single });
  }

  return result.filter(
    (item, index, all) => all.findIndex((other) => other.url === item.url) === index
  );
}

function responseText(data: Record<string, unknown>) {
  const value = data.reply || data.output || data.text || data.message || data.report_content;
  return typeof value === "string" && value.trim()
    ? value.trim()
    : "The advisor completed the request, but returned no text response.";
}

export default function DataAdvisor() {
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [sending, setSending] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length) setMessages(parsed);
      }
    } catch {
      // Start with a clean conversation when storage is unavailable.
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      // Ignore storage failures.
    }
  }, [messages, loaded]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  function selectFiles(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files || []);
    setFiles((current) => [...current, ...selected].slice(0, 5));
    event.target.value = "";
  }

  function removeFile(index: number) {
    setFiles((current) => current.filter((_, itemIndex) => itemIndex !== index));
  }

  async function sendMessage(event?: FormEvent) {
    event?.preventDefault();
    const text = input.trim();
    if ((!text && files.length === 0) || sending) return;

    setMessages((current) => [
      ...current,
      { role: "user", text: text || "Please analyze the uploaded files.", files: files.map((file) => ({ name: file.name, url: "" })) },
    ]);
    setInput("");
    setSending(true);

    try {
      const form = new FormData();
      form.set("message", text || "Please analyze the uploaded files.");
      form.set("session_id", sessionStorage.getItem(SESSION_KEY) || crypto.randomUUID());
      form.set("job_id", crypto.randomUUID());
      files.forEach((file) => form.append("data", file, file.name));

      const response = await fetch("/api/data-advisor", { method: "POST", body: form });
      const rawResponse = await response.text();
      let data: Record<string, unknown> = {};
      if (rawResponse.trim()) {
        try {
          const parsed: unknown = JSON.parse(rawResponse);
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            data = parsed as Record<string, unknown>;
          } else if (typeof parsed === "string") {
            data = { reply: parsed };
          }
        } catch {
          data = { reply: rawResponse.trim() };
        }
      }
      if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "Data Advisor is unavailable.");

      if (typeof data.session_id === "string") sessionStorage.setItem(SESSION_KEY, data.session_id);
      setMessages((current) => [
        ...current,
        { role: "bot", text: responseText(data), files: extractAttachments(data) },
      ]);
      setFiles([]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          role: "bot",
          error: true,
          text: error instanceof Error ? error.message : "Something went wrong. Please try again.",
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className={styles.shell}>
      <div className={styles.hero}>
        <div className={styles.heroIcon}><BarChart3 size={26} /></div>
        <div>
          <div className={styles.eyebrow}><Sparkles size={13} /> INDEPENDENT DATA ANALYSIS</div>
          <h2 className={styles.heroTitle}>Ask your data better questions.</h2>
          <p className={styles.heroText}>Upload reports or datasets and describe the insight you need. Data Advisor works only with the files and instructions in this conversation.</p>
        </div>
      </div>

      <section className={styles.card} aria-label="Data Advisor chat">
        <header className={styles.header}>
          <span className={styles.avatar}><Bot size={19} /></span>
          <div><strong>Data Advisor</strong><small>Reports, datasets, trends and decisions</small></div>
        </header>

        <div className={styles.messages}>
          {messages.map((message, index) => (
            <div key={index} className={`${styles.message} ${message.role === "user" ? styles.messageUser : styles.messageBot} ${message.error ? styles.error : ""}`}>
              <div className={styles.bubble} dir="auto">{message.text}</div>
              {message.files?.length ? (
                <div className={styles.files}>
                  {message.files.map((file, fileIndex) => (
                    file.url ? (
                      <a key={`${file.url}-${fileIndex}`} href={file.url} target="_blank" rel="noreferrer" className={styles.fileLink}>
                        <FileDown size={15} /> {file.name}
                      </a>
                    ) : <span key={`${file.name}-${fileIndex}`} className={styles.fileLink}><FileText size={15} /> {file.name}</span>
                  ))}
                </div>
              ) : null}
            </div>
          ))}
          {sending && <div className={`${styles.message} ${styles.messageBot}`}><div className={`${styles.bubble} ${styles.typing}`}><Loader2 size={15} className="plan-spinner" /> Analyzing...</div></div>}
          <div ref={endRef} />
        </div>

        {files.length > 0 && (
          <div className={styles.selectedFiles}>
            {files.map((file, index) => <span className={styles.selectedFile} key={`${file.name}-${index}`}><FileText size={14} /> {file.name}<button className={styles.removeFile} type="button" onClick={() => removeFile(index)} aria-label={`Remove ${file.name}`}><X size={13} /></button></span>)}
          </div>
        )}

        <form className={styles.composer} onSubmit={sendMessage}>
          <input ref={fileRef} type="file" hidden multiple accept=".csv,.xls,.xlsx,.pdf,.txt" onChange={selectFiles} />
          <button type="button" className={`${styles.composerButton} ${styles.attachButton}`} onClick={() => fileRef.current?.click()} aria-label="Attach data or report"><Paperclip size={18} /></button>
          <textarea className={styles.textarea} dir="auto" rows={2} value={input} maxLength={6000} placeholder="Ask what you want to learn from the data..." onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); sendMessage(); } }} />
          <button className={styles.composerButton} type="submit" disabled={sending || (!input.trim() && files.length === 0)} aria-label="Send to Data Advisor"><Send size={17} /></button>
        </form>
      </section>
    </div>
  );
}
