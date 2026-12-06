import {
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { Link } from "react-router-dom";
import {
  ArrowRightIcon,
  CheckCircleIcon,
  KeyRoundIcon,
} from "../../components/Icons";
import { AlertBanner, EmptyState } from "../../components/ui";
import { usePortal } from "../../state/portalContext";

export function StudentCheckInPage() {
  const {
    enrolledModules,
    studentAttendance,
    studentCheckIns,
    markAttendanceByCode,
  } = usePortal();

  const [digits, setDigits] = useState<string[]>(["", "", "", ""]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const codeValue = digits.join("");

  const attendedTotal = studentAttendance.filter((item) => item.present).length;
  const openSessionsCount = studentAttendance.filter(
    (item) => item.active && !item.present
  ).length;

  const focusCell = (index: number) => {
    inputRefs.current[index]?.focus();
    inputRefs.current[index]?.select();
  };

  const handleDigitChange = (index: number, rawValue: string) => {
    const cleaned = rawValue.replace(/\D/g, "");
    if (!cleaned) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }

    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, 4).split("");
      setDigits((prev) => {
        const next = [...prev];
        for (let i = 0; i < 4; i++) {
          next[i] = chars[i] ?? "";
        }
        return next;
      });
      focusCell(Math.min(chars.length, 3));
      return;
    }

    setDigits((prev) => {
      const next = [...prev];
      next[index] = cleaned;
      return next;
    });

    if (index < 3) {
      focusCell(index + 1);
    }
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      e.preventDefault();
      focusCell(index - 1);
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      focusCell(index - 1);
    } else if (e.key === "ArrowRight" && index < 3) {
      e.preventDefault();
      focusCell(index + 1);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 4);
    if (!pasted) return;
    e.preventDefault();
    const chars = pasted.split("");
    setDigits([chars[0] ?? "", chars[1] ?? "", chars[2] ?? "", chars[3] ?? ""]);
    focusCell(Math.min(chars.length, 4) - 1);
  };

  const handleMarkAttendance = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting || codeValue.length !== 4) {
      return;
    }

    setSubmitResult(null);
    setIsSubmitting(true);
    try {
      const result = await markAttendanceByCode(codeValue);
      setSubmitResult({ ok: result.ok, message: result.message });
      if (result.ok) {
        setDigits(["", "", "", ""]);
        focusCell(0);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClear = () => {
    setDigits(["", "", "", ""]);
    setSubmitResult(null);
    focusCell(0);
  };

  return (
    <div className="grid-sidebar">
      <section className="surface-card">
        <div className="card-header">
          <h2 className="card-title">Enter 4-Digit Session Code</h2>
          {openSessionsCount > 0 && (
            <span className="badge badge-success">
              {openSessionsCount} open
            </span>
          )}
        </div>

        <p className="card-subtitle">
          Enter or paste the 4-digit code provided by your instructor while the
          session is open.
        </p>

        <form
          className="form-stack"
          onSubmit={(e) => void handleMarkAttendance(e)}
        >
          <div
            className="otp-grid"
            role="group"
            aria-label="4-digit session code"
          >
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(el) => {
                  inputRefs.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                autoComplete={index === 0 ? "one-time-code" : "off"}
                maxLength={4}
                aria-label={`Digit ${index + 1}`}
                className={digit ? "otp-cell filled" : "otp-cell"}
                value={digit}
                onChange={(e) => handleDigitChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={handlePaste}
                disabled={isSubmitting}
              />
            ))}
          </div>

          {submitResult && (
            <AlertBanner
              tone={submitResult.ok ? "success" : "error"}
              onDismiss={() => setSubmitResult(null)}
            >
              {submitResult.message}
            </AlertBanner>
          )}

          <div className="inline-controls">
            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={codeValue.length !== 4 || isSubmitting}
              style={{ flex: 1, minWidth: 180 }}
            >
              <KeyRoundIcon size={16} />
              {isSubmitting ? "Submitting..." : "Mark Attendance"}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-lg"
              onClick={handleClear}
              disabled={isSubmitting || codeValue.length === 0}
            >
              Clear
            </button>
          </div>
        </form>

        <p
          className="field-hint"
          style={{
            borderTop: "1px solid var(--border)",
            paddingTop: 12,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {attendedTotal} of {studentAttendance.length} sessions attended across{" "}
          {enrolledModules.length} enrolled courses.
        </p>
      </section>

      <section className="surface-card">
        <div className="card-header">
          <div className="card-title-group">
            <h2 className="card-title">Recent Check-Ins</h2>
            <span className="badge badge-neutral">
              {studentCheckIns.length}
            </span>
          </div>
          <Link to="/student/attendance" className="btn btn-secondary btn-sm">
            My Attendance
            <ArrowRightIcon size={14} />
          </Link>
        </div>

        {studentCheckIns.length === 0 ? (
          <EmptyState
            icon={<CheckCircleIcon size={20} />}
            title="No check-ins recorded in this session"
            description="Submit a 4-digit session code on the left, or open My Attendance for your complete history."
            action={
              <Link to="/student/attendance" className="btn btn-secondary btn-sm">
                Open My Attendance
                <ArrowRightIcon size={14} />
              </Link>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Session</th>
                  <th>Course</th>
                  <th>PIN</th>
                  <th>Status</th>
                  <th>Marked At</th>
                </tr>
              </thead>
              <tbody>
                {studentCheckIns.map((item) => {
                  const mod = enrolledModules.find(
                    (m) => m.id === item.moduleId
                  );
                  return (
                    <tr key={item.id}>
                      <td
                        style={{
                          fontWeight: 600,
                          color: "var(--text-primary)",
                        }}
                      >
                        {item.title}
                      </td>
                      <td className="mono">
                        {mod?.code ??
                          (item.moduleId ? `Course #${item.moduleId}` : "—")}
                      </td>
                      <td className="mono">{item.code}</td>
                      <td>
                        <span
                          className={
                            item.alreadyMarked
                              ? "badge badge-neutral"
                              : "badge badge-success"
                          }
                        >
                          {item.alreadyMarked ? "Already Marked" : "Present"}
                        </span>
                      </td>
                      <td>{new Date(item.markedAt).toLocaleString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
