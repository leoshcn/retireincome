import { useState, type FocusEvent, type InputHTMLAttributes } from 'react';
import {
  isValidNumericDraft,
  parseNumericDraft,
  resolveNumericBlur,
} from '../utils/numericInput';

export interface NumericInputProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'type' | 'value' | 'defaultValue' | 'onChange' | 'inputMode'
  > {
  value: number;
  fallback?: number;
  allowDecimal?: boolean;
  onValueChange: (value: number) => void;
}

export function NumericInput({
  value,
  fallback = 0,
  allowDecimal = false,
  onValueChange,
  onFocus,
  onBlur,
  ...rest
}: NumericInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [draft, setDraft] = useState(() => String(value));

  const displayValue = isFocused ? draft : String(value);

  const handleFocus = (e: FocusEvent<HTMLInputElement>) => {
    setDraft(String(value));
    setIsFocused(true);
    onFocus?.(e);
  };

  const handleChange = (raw: string) => {
    if (!isValidNumericDraft(raw, allowDecimal)) {
      return;
    }
    setDraft(raw);
    const parsed = parseNumericDraft(raw);
    if (parsed !== null) {
      onValueChange(parsed);
    }
  };

  const handleBlur = (e: FocusEvent<HTMLInputElement>) => {
    setIsFocused(false);
    const resolved = resolveNumericBlur(draft, fallback);
    if (resolved !== value) {
      onValueChange(resolved);
    }
    onBlur?.(e);
  };

  return (
    <input
      {...rest}
      type="text"
      inputMode={allowDecimal ? 'decimal' : 'numeric'}
      pattern={allowDecimal ? undefined : '[0-9]*'}
      value={displayValue}
      onFocus={handleFocus}
      onChange={(e) => handleChange(e.target.value)}
      onBlur={handleBlur}
    />
  );
}
