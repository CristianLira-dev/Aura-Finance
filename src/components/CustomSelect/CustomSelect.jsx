import { useEffect, useId, useMemo, useRef, useState } from "react";
import { FaCheck, FaChevronDown } from "react-icons/fa6";
import styles from "./CustomSelect.module.css";

function CustomSelect({
  id,
  value,
  onChange,
  options,
  placeholder = "Selecione uma opção",
  disabled = false,
  ariaLabelledBy,
}) {
  const generatedId = useId();
  const selectId = id || `custom-select-${generatedId}`;
  const containerRef = useRef(null);
  const listRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const selectedOption = useMemo(
    () => options.find((option) => String(option.value) === String(value)),
    [options, value],
  );

  useEffect(() => {
    const selectedIndex = options.findIndex((option) => String(option.value) === String(value));
    const firstAvailableIndex = options.findIndex((option) => !option.disabled);
    const nextActiveIndex = selectedIndex >= 0 && !options[selectedIndex]?.disabled
      ? selectedIndex
      : firstAvailableIndex;
    setActiveIndex(nextActiveIndex >= 0 ? nextActiveIndex : 0);
  }, [options, value]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!containerRef.current?.contains(event.target)) setIsOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen) listRef.current?.focus();
  }, [isOpen]);

  const selectOption = (option) => {
    if (option.disabled) return;
    onChange(option.value);
    setIsOpen(false);
  };

  const handleListKeyDown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      setIsOpen(false);
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      let nextIndex = activeIndex;

      do {
        nextIndex = (nextIndex + direction + options.length) % options.length;
      } while (options[nextIndex]?.disabled && nextIndex !== activeIndex);

      setActiveIndex(nextIndex);
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectOption(options[activeIndex]);
    }
  };

  const toggleMenu = () => {
    if (!disabled) setIsOpen((current) => !current);
  };

  const handleTriggerKeyDown = (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!disabled) setIsOpen(true);
    }
  };

  return (
    <div ref={containerRef} className={`${styles.container} ${isOpen ? styles.openContainer : ""}`}>
      <button
        id={selectId}
        type="button"
        className={`${styles.trigger} ${isOpen ? styles.open : ""}`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={`${selectId}-listbox`}
        aria-labelledby={ariaLabelledBy}
        disabled={disabled}
        onClick={toggleMenu}
        onKeyDown={handleTriggerKeyDown}
      >
        <span className={selectedOption ? styles.value : styles.placeholder}>
          {selectedOption?.label || placeholder}
        </span>
        <FaChevronDown className={styles.chevron} aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          ref={listRef}
          id={`${selectId}-listbox`}
          className={styles.menu}
          role="listbox"
          aria-labelledby={ariaLabelledBy}
          aria-activedescendant={`${selectId}-option-${activeIndex}`}
          tabIndex={-1}
          onKeyDown={handleListKeyDown}
        >
          {options.map((option, index) => {
            const isSelected = String(option.value) === String(value);
            return (
              <button
                id={`${selectId}-option-${index}`}
                key={String(option.value)}
                type="button"
                role="option"
                aria-selected={isSelected}
                disabled={option.disabled}
                className={`${styles.option} ${isSelected ? styles.selected : ""} ${index === activeIndex ? styles.active : ""}`}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => selectOption(option)}
              >
                <span>{option.label}</span>
                {isSelected && <FaCheck aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default CustomSelect;
