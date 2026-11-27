
import styles from "./startup-consultant.module.css";

export default function StartupConsultantLoading() {
  return (
    <main className={styles.loadingScreen} aria-live="polite">
      <div className={styles.loadingContent}>
        <span className={styles.loadingSpinner} aria-hidden="true" />
        <p className={styles.loadingText}>Loading Startup Consultant...</p>
      </div>
    </main>
  );
}
