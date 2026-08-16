import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FaCalendarAlt, FaChevronLeft, FaChevronRight } from "react-icons/fa";
import {
  createCalendarDays,
  formatBrDate,
  formatIsoDate,
  formatMonthYear,
  isSameCalendarDate,
  parseBrDate,
  parseIsoDate,
} from "../../lib/date";
import { calculateDatePickerPosition } from "./position";
import styles from "./DatePicker.module.css";

const weekDays = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function shiftMonth(date, amount) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

function getViewportSize() {
  const viewport = window.visualViewport;
  return {
    width: viewport?.width || document.documentElement.clientWidth || window.innerWidth,
    height: viewport?.height || window.innerHeight,
  };
}

function DatePicker({
  id,
  value = "",
  onChange,
  min,
  max,
  placeholder = "DD/MM/AAAA",
  ariaLabelledBy,
  disabled = false,
}) {
  const generatedId = useId();
  const inputId = id || `date-picker-${generatedId}`;
  const containerRef = useRef(null);
  const calendarRef = useRef(null);
  const calendarInteractionRef = useRef(false);
  const selectedDate = useMemo(() => parseIsoDate(value), [value]);
  const minDate = useMemo(() => parseIsoDate(min), [min]);
  const maxDate = useMemo(() => parseIsoDate(max), [max]);
  const [isOpen, setIsOpen] = useState(false);
  const [draftValue, setDraftValue] = useState(formatBrDate(value));
  const [viewDate, setViewDate] = useState(() => startOfMonth(selectedDate || minDate || new Date()));
  const [error, setError] = useState("");
  const [calendarPosition, setCalendarPosition] = useState(null);

  const calendarDays = useMemo(() => createCalendarDays(viewDate), [viewDate]);

  useEffect(() => {
    setDraftValue(formatBrDate(value));
    if (!isOpen && selectedDate) setViewDate(startOfMonth(selectedDate));
  }, [value, selectedDate, isOpen]);

  useEffect(() => {
    const handlePointerDownOutside = (event) => {
      const isInsideInput = containerRef.current?.contains(event.target);
      const isInsideCalendar = calendarRef.current?.contains(event.target);
      if (!isInsideInput && !isInsideCalendar) {
        setIsOpen(false);
        setCalendarPosition(null);
      }
    };

    document.addEventListener("pointerdown", handlePointerDownOutside);
    return () => document.removeEventListener("pointerdown", handlePointerDownOutside);
  }, []);

  useLayoutEffect(() => {
    if (!isOpen || !containerRef.current || !calendarRef.current) return undefined;

    let frameId;
    const updatePosition = () => {
      cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(() => {
        const anchorRect = containerRef.current?.getBoundingClientRect();
        const calendarRect = calendarRef.current?.getBoundingClientRect();
        if (!anchorRect || !calendarRect) return;
        setCalendarPosition(calculateDatePickerPosition(anchorRect, calendarRect, getViewportSize()));
      });
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    window.visualViewport?.addEventListener("resize", updatePosition);
    window.visualViewport?.addEventListener("scroll", updatePosition);

    let resizeObserver;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(updatePosition);
      resizeObserver.observe(containerRef.current);
      resizeObserver.observe(calendarRef.current);
    }

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      window.visualViewport?.removeEventListener("resize", updatePosition);
      window.visualViewport?.removeEventListener("scroll", updatePosition);
      resizeObserver?.disconnect();
    };
  }, [isOpen, viewDate, error, draftValue]);

  const isAllowedDate = (date) => {
    if (!date) return false;
    if (minDate && date < minDate) return false;
    if (maxDate && date > maxDate) return false;
    return true;
  };

  const closeCalendar = () => {
    setIsOpen(false);
    setCalendarPosition(null);
    calendarInteractionRef.current = false;
  };

  const selectDate = (date) => {
    if (!isAllowedDate(date)) {
      setError("Escolha uma data dentro do período permitido.");
      return;
    }

    onChange(formatIsoDate(date));
    setDraftValue(formatBrDate(date));
    setError("");
    closeCalendar();
  };

  const commitDraft = () => {
    if (!draftValue.trim()) {
      setError("Informe uma data.");
      return;
    }

    const parsedDate = parseBrDate(draftValue);
    if (!parsedDate) {
      setError("Digite uma data válida no formato DD/MM/AAAA.");
      return;
    }

    selectDate(parsedDate);
  };

  const handleInputChange = (event) => {
    const digits = event.target.value.replace(/\D/g, "").slice(0, 8);
    let formatted = digits;
    if (digits.length > 2) formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`;
    if (digits.length > 4) formatted = `${formatted.slice(0, 5)}/${formatted.slice(5)}`;

    setDraftValue(formatted);
    setError("");

    if (digits.length === 8) {
      const parsedDate = parseBrDate(formatted);
      if (!parsedDate) {
        setError("Digite uma data válida no formato DD/MM/AAAA.");
      } else if (!isAllowedDate(parsedDate)) {
        setError("Escolha uma data dentro do período permitido.");
      }
    }
  };

  const handleInputKeyDown = (event) => {
    if (event.key === "ArrowDown" || event.key === "Enter") {
      event.preventDefault();
      if (event.key === "Enter" && isOpen && draftValue.length === 10) {
        commitDraft();
      } else {
        setIsOpen(true);
        setCalendarPosition(null);
      }
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      closeCalendar();
    }
  };

  const handleOpen = () => {
    if (disabled) return;
    setError("");
    if (selectedDate) setViewDate(startOfMonth(selectedDate));
    setCalendarPosition(null);
    setIsOpen(true);
  };

  const handleInputBlur = (event) => {
    if (calendarInteractionRef.current || calendarRef.current?.contains(event.relatedTarget)) return;

    window.setTimeout(() => {
      if (calendarInteractionRef.current || calendarRef.current?.contains(document.activeElement)) return;
      if (draftValue.length === 10) commitDraft();
    }, 0);
  };

  const moveMonth = (amount) => {
    setCalendarPosition(null);
    setViewDate((currentDate) => shiftMonth(currentDate, amount));
  };

  const today = useMemo(() => new Date(), []);
  const calendarPortalTarget = typeof document !== "undefined" ? document.body : null;
  const calendar = isOpen && calendarPortalTarget ? (
    <div
      ref={calendarRef}
      id={`${inputId}-calendar`}
      className={styles.calendar}
      role="dialog"
      aria-label="Calendário"
      data-placement={calendarPosition?.placement || "below"}
      style={{
        top: `${calendarPosition?.top ?? 0}px`,
        left: `${calendarPosition?.left ?? 0}px`,
        width: `${calendarPosition?.width ?? 286}px`,
        maxHeight: `${calendarPosition?.maxHeight ?? Math.max(window.innerHeight - 24, 0)}px`,
        visibility: calendarPosition ? "visible" : "hidden",
      }}
      onPointerDown={() => { calendarInteractionRef.current = true; }}
      onPointerUp={() => { calendarInteractionRef.current = false; }}
    >
      <div className={styles.calendarHeader}>
        <button type="button" className={styles.navButton} onClick={() => moveMonth(-1)} aria-label="Mês anterior">
          <FaChevronLeft aria-hidden="true" />
        </button>
        <div className={styles.monthLabel} aria-live="polite">
          {formatMonthYear(viewDate)}
        </div>
        <button type="button" className={styles.navButton} onClick={() => moveMonth(1)} aria-label="Próximo mês">
          <FaChevronRight aria-hidden="true" />
        </button>
      </div>

      <div className={styles.calendarToolbar}>
        <span>Selecione uma data</span>
        <button type="button" className={styles.todayButton} onClick={() => selectDate(today)} disabled={!isAllowedDate(today)}>
          Hoje
        </button>
      </div>

      <div className={styles.weekdays} aria-hidden="true">
        {weekDays.map((day) => <span key={day}>{day}</span>)}
      </div>

      <div className={styles.daysGrid} role="grid" aria-label={formatMonthYear(viewDate)}>
        {calendarDays.map(({ date, outsideMonth }) => {
          const isoDate = formatIsoDate(date);
          const isSelected = isSameCalendarDate(date, selectedDate);
          const isToday = isSameCalendarDate(date, today);
          const isDisabled = !isAllowedDate(date);
          return (
            <button
              key={isoDate}
              type="button"
              role="gridcell"
              aria-label={formatBrDate(date)}
              aria-selected={isSelected}
              disabled={isDisabled}
              className={`${styles.dayButton} ${outsideMonth ? styles.outsideMonth : ""} ${isSelected ? styles.selectedDay : ""} ${isToday ? styles.today : ""}`}
              onClick={() => selectDate(date)}
            >
              {date.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  ) : null;

  return (
    <div ref={containerRef} className={styles.container}>
      <div className={`${styles.inputShell} ${isOpen ? styles.inputShellOpen : ""} ${error ? styles.inputShellError : ""}`}>
        <input
          id={inputId}
          className={styles.input}
          type="text"
          inputMode="numeric"
          role="combobox"
          value={draftValue}
          disabled={disabled}
          autoComplete="off"
          placeholder={placeholder}
          aria-label={ariaLabelledBy ? undefined : "Data"}
          aria-labelledby={ariaLabelledBy}
          aria-autocomplete="none"
          aria-expanded={isOpen}
          aria-haspopup="dialog"
          aria-controls={`${inputId}-calendar`}
          aria-invalid={Boolean(error)}
          onFocus={handleOpen}
          onClick={handleOpen}
          onChange={handleInputChange}
          onBlur={handleInputBlur}
          onKeyDown={handleInputKeyDown}
        />
        <FaCalendarAlt className={styles.inputIcon} aria-hidden="true" />
      </div>

      {error && <p className={styles.error} role="alert">{error}</p>}
      {calendarPortalTarget && createPortal(calendar, calendarPortalTarget)}
    </div>
  );
}

export default DatePicker;
