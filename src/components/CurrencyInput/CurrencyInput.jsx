import { useEffect, useRef, useState } from "react";
import {
  centsToNumber,
  digitsToCents,
  formatCurrencyFromCents,
  numberToCents,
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
  const [displayValue, setDisplayValue] = useState(() => (
    value === "" || value === null || value === undefined
      ? ""
      : formatCurrencyFromCents(numberToCents(value))
  ));

  useEffect(() => {
    if (document.activeElement === inputRef.current) return;

    const nextValue = value === "" || value === null || value === undefined
      ? ""
      : formatCurrencyFromCents(numberToCents(value));
    setDisplayValue(nextValue);
  }, [value]);

  const handleChange = (event) => {
    const rawValue = event.target.value;
    const digitsBeforeCaret = countDigitsBeforePosition(rawValue, event.target.selectionStart || 0);
    const rawDigits = rawValue.replace(/\D/g, "");
    const cents = digitsToCents(rawDigits);
    const nextDisplayValue = rawDigits ? formatCurrencyFromCents(cents) : "";

    setDisplayValue(nextDisplayValue);
    onValueChange(centsToNumber(cents));

    requestAnimationFrame(() => {
      const caretPosition = getCaretPositionForDigitCount(nextDisplayValue, digitsBeforeCaret);
      inputRef.current?.setSelectionRange(caretPosition, caretPosition);
    });
  };

  return (
    <input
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
      {...props}
    />
  );
}

export default CurrencyInput;
