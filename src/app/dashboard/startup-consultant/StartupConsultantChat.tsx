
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

const WELCOME_MESSAGE =
  "Welcome! I'm your Startup Consultant. Tell me about your startup idea, and let's work together to turn it into a business.";

export default function StartupConsultantChat({
  userId,
}: {
  userId: string;
}) {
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
          data.error || "The consultant is unavailable."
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
              : "Something went wrong. Please try again.",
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
            <strong>Startup Consultant</strong>
            <span>AI Business Advisor</span>
          </div>
        </div>

        <button
          type="button"
          onClick={startNewConversation}
          className={styles.newChatButton}
          disabled={sending}
        >
          <Plus size={15} />
          New Chat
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
              {message.text}
            </div>

            {message.files &&
              message.files.length > 0 && (
                <div className={styles.reportFiles}>
                  <strong>
                    Your business plan is ready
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
                          ? "Arabic Business Plan"
                          : "English Business Plan"}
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
              Consultant is thinking...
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
          placeholder="Tell me about your startup idea..."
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
          aria-label="Send message"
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
