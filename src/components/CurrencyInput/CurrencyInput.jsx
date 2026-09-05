import { useEffect, useRef, useState } from "react";
import {
  appendDigitToCents,
  appendDigitsToCents,
  centsToNumber,
  digitsToCents,
  formatCurrencyFromCents,
  numberToCents,
  removeLastDigitFromCents,
} from "../../lib/currency";
import styles from "./CurrencyInput.module.css";

function countDigitsBeforePosition(value, position) {
  return value.slice(0, position).replace(/\D/g, "").length;
}

function getCaretPositionForDigitCount(value, digitCount) {
  if (digitCount <= 0) return 0;

  let currentDigitCount = 0;
  for (let index = 0; index < value.length; index += 1) {
    if (/\d/.test(value[index])) currentDigitCount += 1;
    if (currentDigitCount === digitCount) return index + 1;
  }

  return value.length;
}

function CurrencyInput({
  id,
  value,
  onValueChange,
  className = "",
  placeholder = "R$ 0,00",
  disabled = false,
  ...props
}) {
  const inputRef = useRef(null);
  const centsRef = useRef(
    value === "" || value === null || value === undefined
      ? 0
      : numberToCents(value),
  );
  const [displayValue, setDisplayValue] = useState(() => (
    value === "" || value === null || value === undefined
      ? ""
      : formatCurrencyFromCents(numberToCents(value))
  ));

  const moveCaretToEnd = () => {
    requestAnimationFrame(() => {
      const input = inputRef.current;
      if (!input) return;

      const end = input.value.length;
      if (input.selectionStart !== end || input.selectionEnd !== end) {
        input.setSelectionRange(end, end);
      }
    });
  };

  useEffect(() => {
    const nextCents = value === "" || value === null || value === undefined
      ? 0
      : numberToCents(value);
    centsRef.current = nextCents;

    if (document.activeElement === inputRef.current) return;

    const nextValue = value === "" || value === null || value === undefined
      ? ""
      : formatCurrencyFromCents(nextCents);
    setDisplayValue(nextValue);
  }, [value]);

  const commitCents = (cents) => {
    centsRef.current = cents;
    setDisplayValue(formatCurrencyFromCents(cents));
    onValueChange(centsToNumber(cents));
    moveCaretToEnd();
  };

  const handleChange = (event) => {
    const rawValue = event.target.value;
    const rawDigits = rawValue.replace(/\D/g, "");
    const cents = digitsToCents(rawDigits);

    commitCents(cents);
  };

  const handleKeyDown = (event) => {
    if (/^\d$/.test(event.key)) {
      event.preventDefault();
      commitCents(appendDigitToCents(centsRef.current, event.key));
      return;
    }

    if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      commitCents(removeLastDigitFromCents(centsRef.current));
      return;
    }

    if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      moveCaretToEnd();
      return;
    }

    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
    }
  };

  const handlePaste = (event) => {
    event.preventDefault();
    const pastedDigits = event.clipboardData?.getData("text") || "";
    const nextCents = appendDigitsToCents(centsRef.current, pastedDigits);
    commitCents(nextCents);
  };

  const handleCut = (event) => {
    event.preventDefault();
    moveCaretToEnd();
  };

  const handleDrop = (event) => {
    event.preventDefault();
    moveCaretToEnd();
  };

  const handleSelection = () => {
    moveCaretToEnd();
  };

  return (
    <input
      {...props}
      ref={inputRef}
      id={id}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      className={`${styles.input} ${className}`.trim()}
      value={displayValue}
      placeholder={placeholder}
      disabled={disabled}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      onPaste={handlePaste}
      onCut={handleCut}
      onDrop={handleDrop}
      onFocus={handleSelection}
      onClick={handleSelection}
      onSelect={handleSelection}
    />
  );
}

export default CurrencyInput;
