import type { ReactNode } from "react";
import styles from "./report-content.module.css";

function label(key: string) {
  return key
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

export default function ReportContent({ value }: { value: unknown }): ReactNode {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "string" || typeof value === "number") {
    return <p className={styles.paragraph}>{String(value)}</p>;
  }
  if (typeof value === "boolean") {
    return <p className={styles.paragraph}>{value ? "Yes" : "No"}</p>;
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return <p className={styles.muted}>No content provided.</p>;
    return (
      <ul className={styles.list}>
        {value.map((item, index) => (
          <li key={index}><ReportContent value={item} /></li>
        ))}
      </ul>
    );
  }
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) return <p className={styles.muted}>No content provided.</p>;
    return (
      <div className={styles.object}>
        {entries.map(([key, item]) => (
          <section className={styles.field} key={key}>
            <h3>{label(key)}</h3>
            <ReportContent value={item} />
          </section>
        ))}
      </div>
    );
  }
  return null;
}
