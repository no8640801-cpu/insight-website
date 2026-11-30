"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
} from "lucide-react";
import { SERVICES } from "@/lib/expert-directory";
import { T, useLang, type Lang } from "@/lib/i18n";

type Slot = { time: string; available: boolean };
type DayStatus = "free" | "partial" | "busy" | "off" | "closed";
type Day = { date: string; status: DayStatus; reason?: string; slots: Slot[] };

type Props = {
  expertSlug: string;
  expertName: string;
  jobs: { id: string; title: string | null }[];
};

const WEEKDAYS = [
  { en: "Sun", ar: "الأحد" },
  { en: "Mon", ar: "الإثنين" },
  { en: "Tue", ar: "الثلاثاء" },
  { en: "Wed", ar: "الأربعاء" },
  { en: "Thu", ar: "الخميس" },
  { en: "Fri", ar: "الجمعة" },
  { en: "Sat", ar: "السبت" },
];

const SERVICE_LABEL: Record<string, { en: string; ar: string }> = {
  "Expert Consultation": { en: "Expert Consultation", ar: "استشارة خبير" },
  "Analysis Review": { en: "Analysis Review", ar: "مراجعة التحليل" },
};

const LOAD_ERROR_FALLBACK = "Could not load the schedule.";

function formatTime(time: string, lang: Lang = "en") {
  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? (lang === "ar" ? "م" : "PM") : lang === "ar" ? "ص" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

function formatLongDate(date: string, lang: Lang = "en") {
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

function monthLabel(month: string, lang: Lang = "en") {
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T00:00:00Z`));
}

const STATUS_LABEL: Record<DayStatus, { en: string; ar: string }> = {
  free: { en: "Free", ar: "متاح" },
  partial: { en: "Few slots", ar: "مواعيد قليلة" },
  busy: { en: "Busy", ar: "مشغول" },
  off: { en: "Off", ar: "إجازة" },
  closed: { en: "Closed", ar: "مغلق" },
};

export default function ExpertBooking({ expertSlug, expertName, jobs }: Props) {
  const { lang, t } = useLang();
  const [days, setDays] = useState<Day[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [month, setMonth] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");

  const [service, setService] = useState<string>(SERVICES[0]);
  const [jobId, setJobId] = useState("");

  const [booking, setBooking] = useState(false);
  const [bookError, setBookError] = useState("");
  const [bookedAt, setBookedAt] = useState<{
    date: string;
    time: string;
    inApp: boolean;
  } | null>(null);

  const loadAvailability = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    try {
      const response = await fetch(
        `/api/experts/availability?expert=${encodeURIComponent(expertSlug)}`,
        { cache: "no-store" }
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not load the schedule.");
      }

      const loaded: Day[] = data.days;
      setDays(loaded);
      setMonth((current) => current || loaded[0]?.date.slice(0, 7) || "");
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Could not load the schedule."
      );
    } finally {
      setLoading(false);
    }
  }, [expertSlug]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadAvailability();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadAvailability]);

  const dayMap = useMemo(
    () => new Map(days.map((day) => [day.date, day])),
    [days]
  );
  const months = useMemo(
    () => Array.from(new Set(days.map((day) => day.date.slice(0, 7)))),
    [days]
  );
  const monthIndex = months.indexOf(month);

  const cells = useMemo(() => {
    if (!month) return [];
    const [y, m] = month.split("-").map(Number);
    const firstWeekday = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
    const total = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const result: (string | null)[] = Array(firstWeekday).fill(null);
    for (let d = 1; d <= total; d++) {
      result.push(`${month}-${String(d).padStart(2, "0")}`);
    }
    return result;
  }, [month]);

  const selectedDay = selectedDate ? dayMap.get(selectedDate) : undefined;

  function pickDay(date: string) {
    setSelectedDate(date);
    setSelectedTime("");
    setBookError("");
    setBookedAt(null);
  }

  async function handleBook() {
    if (!selectedDate || !selectedTime) return;

    setBooking(true);
    setBookError("");

    try {
      const response = await fetch("/api/experts/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expert: expertSlug,
          date: selectedDate,
          time: selectedTime,
          service,
          jobId: service === "Analysis Review" && jobId ? jobId : undefined,
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        setBookError(
          data.error ||
            t("The booking could not be completed.", "تعذر إتمام الحجز.")
        );
        // The slot may have been taken meanwhile: refresh the calendar
        if (response.status === 409) {
          setSelectedTime("");
          loadAvailability();
        }
        return;
      }

      setBookedAt({
        date: selectedDate,
        time: selectedTime,
        inApp: Boolean(data.can_cancel_in_app),
      });
      setSelectedTime("");
      loadAvailability();
    } catch {
      setBookError(t("Something went wrong. Please try again.", "حدث خطأ ما. يرجى المحاولة مرة أخرى."));
    } finally {
      setBooking(false);
    }
  }

  if (loading && days.length === 0) {
    return (
      <div className="expert-loading">
        <Loader2 size={20} className="plan-spinner" />
        <T
          en={`Loading ${expertName}'s schedule...`}
          ar={`جارٍ تحميل جدول ${expertName}...`}
        />
      </div>
    );
  }

  if (loadError && days.length === 0) {
    return (
      <div className="plan-feedback error">
        <AlertCircle size={15} />
        {loadError === LOAD_ERROR_FALLBACK
          ? t("Could not load the schedule.", "تعذر تحميل الجدول.")
          : loadError}
      </div>
    );
  }

  return (
    <div className="expert-booking">
      {bookedAt && (
        <div className="upgrade-banner success">
          <CalendarCheck size={19} />
          <div>
            <strong>
              <T en="Your meeting is booked!" ar="تم حجز اجتماعك!" />
            </strong>
            <p>
              <T
                en={`${formatLongDate(bookedAt.date)} at ${formatTime(bookedAt.time)} (Cairo time) with ${expertName}. A confirmation email is on its way. You can cancel up to 1 hour before the meeting${
                  bookedAt.inApp
                    ? " from the My Bookings section."
                    : " using the link in that email."
                }`}
                ar={`${formatLongDate(bookedAt.date, "ar")} الساعة ${formatTime(bookedAt.time, "ar")} (بتوقيت القاهرة) مع ${expertName}. سيصلك بريد إلكتروني للتأكيد. يمكنك إلغاء الاجتماع قبل موعده بساعة على الأقل${
                  bookedAt.inApp
                    ? " من قسم حجوزاتي."
                    : " عبر الرابط الموجود في هذا البريد."
                }`}
              />
            </p>
            <Link href="/dashboard/experts">
              <T en="View My Bookings →" ar="عرض حجوزاتي ←" />
            </Link>
          </div>
        </div>
      )}

      <div className="expert-calendar-wrap">
        <div className="expert-calendar">
          <div className="expert-calendar-head">
            <button
              type="button"
              onClick={() => setMonth(months[monthIndex - 1])}
              disabled={monthIndex <= 0}
              aria-label={t("Previous month", "الشهر السابق")}
            >
              <ChevronLeft size={18} />
            </button>
            <strong>{month && monthLabel(month, lang)}</strong>
            <button
              type="button"
              onClick={() => setMonth(months[monthIndex + 1])}
              disabled={monthIndex < 0 || monthIndex >= months.length - 1}
              aria-label={t("Next month", "الشهر التالي")}
            >
              <ChevronRight size={18} />
            </button>
          </div>

          <div className="expert-calendar-grid">
            {WEEKDAYS.map((weekday) => (
              <span key={weekday.en} className="expert-weekday">
                {t(weekday.en, weekday.ar)}
              </span>
            ))}

            {cells.map((date, index) => {
              if (!date) return <span key={`e${index}`} />;

              const day = dayMap.get(date);
              const status: DayStatus | "none" = day?.status ?? "none";
              const selectable = status === "free" || status === "partial";

              return (
                <button
                  key={date}
                  type="button"
                  disabled={!selectable}
                  onClick={() => pickDay(date)}
                  title={
                    day
                      ? `${t(STATUS_LABEL[day.status].en, STATUS_LABEL[day.status].ar)}${day.reason ? ` — ${day.reason}` : ""}`
                      : ""
                  }
                  className={`expert-day ${status} ${
                    selectedDate === date ? "selected" : ""
                  }`}
                >
                  <span>{Number(date.slice(8))}</span>
                  {day && (
                    <small>
                      {t(STATUS_LABEL[day.status].en, STATUS_LABEL[day.status].ar)}
                    </small>
                  )}
                </button>
              );
            })}
          </div>

          <div className="expert-legend">
            <span className="free">
              <T en="Free" ar="متاح" />
            </span>
            <span className="partial">
              <T en="Few slots" ar="مواعيد قليلة" />
            </span>
            <span className="busy">
              <T en="Busy" ar="مشغول" />
            </span>
            <span className="off">
              <T en="Off / holiday" ar="إجازة / عطلة" />
            </span>
          </div>
        </div>

        <div className="expert-slots-panel">
          {!selectedDay ? (
            <p className="expert-hint">
              <T
                en={`Select a free day on the calendar to see ${expertName}'s available times.`}
                ar={`اختر يومًا متاحًا من التقويم لعرض المواعيد المتاحة لدى ${expertName}.`}
              />
            </p>
          ) : (
            <>
              <h3>{formatLongDate(selectedDay.date, lang)}</h3>
              <p className="expert-hint">
                <Clock size={13} />{" "}
                <T
                  en="1-hour meetings · Cairo time"
                  ar="اجتماعات لمدة ساعة · بتوقيت القاهرة"
                />
              </p>

              <div className="expert-slots">
                {selectedDay.slots.map((slot) => (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={!slot.available}
                    onClick={() => {
                      setSelectedTime(slot.time);
                      setBookError("");
                      setBookedAt(null);
                    }}
                    className={`expert-slot ${
                      selectedTime === slot.time ? "selected" : ""
                    }`}
                  >
                    {formatTime(slot.time, lang)}
                    {!slot.available && (
                      <small>
                        <T en="Busy" ar="مشغول" />
                      </small>
                    )}
                  </button>
                ))}
              </div>

              {selectedTime && (
                <div className="expert-confirm">
                  <label>
                    <T en="Service" ar="الخدمة" />
                    <select
                      value={service}
                      onChange={(e) => setService(e.target.value)}
                    >
                      {SERVICES.map((item) => (
                        <option key={item} value={item}>
                          {SERVICE_LABEL[item] ? t(SERVICE_LABEL[item].en, SERVICE_LABEL[item].ar) : item}
                        </option>
                      ))}
                    </select>
                  </label>

                  {service === "Analysis Review" && jobs.length > 0 && (
                    <label>
                      <T
                        en="Analysis to review (optional)"
                        ar="التحليل المراد مراجعته (اختياري)"
                      />
                      <select
                        value={jobId}
                        onChange={(e) => setJobId(e.target.value)}
                      >
                        <option value="">{t("— None —", "— لا يوجد —")}</option>
                        {jobs.map((job) => (
                          <option key={job.id} value={job.id}>
                            {job.title || t("Untitled analysis", "تحليل بلا عنوان")}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  <button
                    type="button"
                    className="plan-upgrade-button upgrade-pay-button"
                    onClick={handleBook}
                    disabled={booking}
                  >
                    {booking ? (
                      <>
                        <Loader2 size={17} className="plan-spinner" />
                        <T en="Booking your meeting..." ar="جارٍ حجز اجتماعك..." />
                      </>
                    ) : (
                      <>
                        <CalendarCheck size={16} />
                        <T
                          en={`Confirm ${formatTime(selectedTime)}`}
                          ar={`تأكيد ${formatTime(selectedTime, "ar")}`}
                        />
                      </>
                    )}
                  </button>

                  <p className="expert-hint">
                    <T
                      en="You can cancel up to 1 hour before the meeting."
                      ar="يمكنك الإلغاء قبل موعد الاجتماع بساعة على الأقل."
                    />
                  </p>
                </div>
              )}

              {bookError && (
                <div className="plan-feedback error">
                  <AlertCircle size={15} />
                  {bookError}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
