import { useEffect, useId, useMemo, useRef, useState } from "react";
import { FaCheck, FaChevronDown, FaPlus } from "react-icons/fa6";
import styles from "../TransactionModal/TransactionModal.module.css";
import { getCategorySuggestions, normalize } from "./categoryOptions";

function CategoryCombobox({ id, ariaLabelledBy, type, value, onChange, disabled = false }) {
  const generatedId = useId();
  const inputId = id || `category-combobox-${generatedId}`;
  const containerRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const suggestions = useMemo(() => getCategorySuggestions(type, value), [type, value]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!containerRef.current?.contains(event.target)) setIsOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    setActiveIndex(0);
  }, [type, value]);

  const selectSuggestion = (suggestion) => {
    if (!suggestion) return;
    onChange(suggestion.value);
    setIsOpen(false);
  };

  const selectCurrentValue = () => {
    const activeSuggestion = suggestions[activeIndex];
    if (activeSuggestion) {
      selectSuggestion(activeSuggestion);
      return;
    }

    if (value.trim()) setIsOpen(false);
  };

  const handleKeyDown = (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setIsOpen(true);
      if (!suggestions.length) return;
      const direction = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((currentIndex) => (
        (currentIndex + direction + suggestions.length) % suggestions.length
      ));
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      selectCurrentValue();
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      setIsOpen(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`${styles.categoryCombobox} ${isOpen ? styles.categoryComboboxOpen : ""}`}
    >
      <div className={`${styles.categoryInputShell} ${isOpen ? styles.categoryInputShellOpen : ""}`}>
        <input
          id={inputId}
          className={styles.categoryInput}
          type="text"
          role="combobox"
          value={value}
          disabled={disabled}
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          aria-controls={`${inputId}-listbox`}
          aria-labelledby={ariaLabelledBy}
          aria-activedescendant={isOpen && suggestions.length ? `${inputId}-option-${activeIndex}` : undefined}
          placeholder="Ex.: Moradia"
          onFocus={() => setIsOpen(true)}
          onChange={(event) => {
            onChange(event.target.value);
            setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
        />
        <FaChevronDown className={styles.categoryChevron} aria-hidden="true" />
      </div>

      {isOpen && (
        <div
          id={`${inputId}-listbox`}
          className={styles.categoryMenu}
          role="listbox"
          aria-labelledby={ariaLabelledBy}
        >
          {suggestions.length > 0 ? suggestions.map((suggestion, index) => {
            const isSelected = normalize(suggestion.value) === normalize(value);
            const optionId = `${inputId}-option-${index}`;
            return (
              <button
                id={optionId}
                key={`${suggestion.isCustom ? "custom" : "suggested"}-${suggestion.value}`}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={`${styles.categoryOption} ${index === activeIndex ? styles.categoryOptionActive : ""}`}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => selectSuggestion(suggestion)}
              >
                {suggestion.isCustom ? <FaPlus aria-hidden="true" /> : <span className={styles.categoryDot} aria-hidden="true" />}
                <span>{suggestion.label}</span>
                {isSelected && !suggestion.isCustom && <FaCheck className={styles.categoryCheck} aria-hidden="true" />}
              </button>
            );
          }) : (
            <div className={styles.categoryEmpty} role="status">
              Digite uma categoria personalizada para utilizá-la.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default CategoryCombobox;
