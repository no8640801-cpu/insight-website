
"use client";

import {
  useEffect,
  useRef,
  useState,
  FormEvent,
} from "react";

import {
  Bot,
  Send,
  Loader2,
  Plus,
  Download,
  FileText,
} from "lucide-react";

import { useLang } from "@/lib/i18n";
import styles from "./startup-consultant.module.css";

type ReportFile = {
  name: string;
  lang: string;
  filename: string;
  storage_path: string;
  download_url: string;
};

type Message = {
  id: string;
  role: "user" | "bot";
  text: string;
  error?: boolean;
  files?: ReportFile[];
};

const WELCOME_AR =
  "مرحبًا! أنا مستشارك للشركات الناشئة. حدثني عن فكرة شركتك الناشئة، ولنعمل معًا على تحويلها إلى مشروع.";

const WELCOME_MESSAGE =
  "Welcome! I'm your Startup Consultant. Tell me about your startup idea, and let's work together to turn it into a business.";

export default function StartupConsultantChat({
  userId,
}: {
  userId: string;
}) {
  const { t } = useLang();
  const [sessionId, setSessionId] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "bot",
      text: WELCOME_MESSAGE,
    },
  ]);

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  const endRef = useRef<HTMLDivElement>(null);

  const storageKey =
    `insight-startup-session:${userId}`;

  useEffect(() => {
    let savedSession = "";

    try {
      savedSession =
        localStorage.getItem(storageKey) || "";
    } catch {
      // Start a new session if storage is unavailable.
    }

    if (!savedSession) {
      savedSession = crypto.randomUUID();

      try {
        localStorage.setItem(storageKey, savedSession);
      } catch {
        // Continue with the in-memory session.
      }
    }

    setSessionId(savedSession);
  }, [storageKey]);

  useEffect(() => {
    endRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, sending]);

  function startNewConversation() {
    const newSession = crypto.randomUUID();

    setSessionId(newSession);
    setMessages([
      {
        id: "welcome-" + newSession,
        role: "bot",
        text: WELCOME_MESSAGE,
      },
    ]);

    setInput("");

    try {
      localStorage.setItem(storageKey, newSession);
    } catch {
      // Ignore storage errors.
    }
  }

  async function handleSend(event: FormEvent) {
    event.preventDefault();

    const text = input.trim();

    if (!text || sending || !sessionId) {
      return;
    }

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      text,
    };

    setMessages((current) => [
      ...current,
      userMessage,
    ]);

    setInput("");
    setSending(true);

    try {
      const response = await fetch(
        "/api/startup-consultant",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: text,
            sessionId,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || t("The consultant is unavailable.", "المستشار غير متاح حاليًا.")
        );
      }

      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "bot",
          text: data.reply,
          files: data.reportFiles || [],
        },
      ]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "bot",
          text:
            error instanceof Error
              ? error.message
              : t("Something went wrong. Please try again.", "حدث خطأ ما. يرجى المحاولة مرة أخرى."),
          error: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className={styles.chatCard}>
      <header className={styles.chatHeader}>
        <div className={styles.botIdentity}>
          <div className={styles.botIcon}>
            <Bot size={22} />
          </div>

          <div>
            <strong>{t("Startup Consultant", "مستشار الشركات الناشئة")}</strong>
            <span>{t("AI Business Advisor", "مستشار أعمال بالذكاء الاصطناعي")}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={startNewConversation}
          className={styles.newChatButton}
          disabled={sending}
        >
          <Plus size={15} />
          {t("New Chat", "محادثة جديدة")}
        </button>
      </header>

      <div className={styles.messages}>
        {messages.map((message) => (
          <div
            key={message.id}
            className={
              message.role === "user"
                ? styles.userMessage
                : styles.botMessage
            }
          >
            <div
              className={
                message.error
                  ? styles.errorBubble
                  : styles.bubble
              }
              dir="auto"
            >
              {message.id.startsWith("welcome")
                ? t(message.text, WELCOME_AR)
                : message.text}
            </div>

            {message.files &&
              message.files.length > 0 && (
                <div className={styles.reportFiles}>
                  <strong>
                    {t("Your business plan is ready", "خطة عملك جاهزة")}
                  </strong>

                  {message.files.map((file) => (
                    <a
                      key={file.storage_path || file.filename}
                      href={file.download_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.reportFile}
                    >
                      <FileText size={18} />

                      <span>
                        {file.lang === "ar"
                          ? t("Arabic Business Plan", "خطة العمل بالعربية")
                          : t("English Business Plan", "خطة العمل بالإنجليزية")}
                      </span>

                      <Download size={17} />
                    </a>
                  ))}
                </div>
              )}
          </div>
        ))}

        {sending && (
          <div className={styles.botMessage}>
            <div className={styles.typing}>
              <Loader2 size={16} />
              {t("Consultant is thinking...", "المستشار يفكر...")}
            </div>
          </div>
        )}

        <div ref={endRef} />
      </div>

      <form
        className={styles.composer}
        onSubmit={handleSend}
      >
        <textarea
          value={input}
          onChange={(event) =>
            setInput(event.target.value)
          }
          placeholder={t("Tell me about your startup idea...", "حدثني عن فكرة شركتك الناشئة...")}
          rows={2}
          maxLength={4000}
          disabled={sending || !sessionId}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !event.shiftKey
            ) {
              event.preventDefault();

              event.currentTarget.form?.requestSubmit();
            }
          }}
        />

        <button
          type="submit"
          disabled={
            sending ||
            !sessionId ||
            !input.trim()
          }
          aria-label={t("Send message", "إرسال الرسالة")}
        >
          {sending ? (
            <Loader2 size={19} />
          ) : (
            <Send size={19} />
          )}
        </button>
      </form>
    </section>
  );
}
