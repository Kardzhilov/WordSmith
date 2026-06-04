import React, { useState } from 'react';
import { TextField, TextFieldProps } from '@mui/material';

type Base = Omit<TextFieldProps, 'value' | 'onChange' | 'type'>;

export interface NumberFieldProps extends Base {
  value: number | null | undefined;
  onChange: (next: number) => void;

  emptyValue?: number;

  allowDecimal?: boolean;
  min?: number;
  max?: number;
}


const NumberField: React.FC<NumberFieldProps> = ({
  value,
  onChange,
  emptyValue = 0,
  allowDecimal = false,
  min,
  max,
  slotProps,
  ...rest
}) => {
  const [text, setText] = useState<string>(
    value === null || value === undefined ? '' : String(value)
  );
  const [lastValue, setLastValue] = useState<number | null | undefined>(value);

  if (value !== lastValue) {
    setLastValue(value);
    const currentParsed = text === '' || text === '-' ? null : Number(text);
    if (currentParsed === null || Number.isNaN(currentParsed) || currentParsed !== value) {
      setText(value === null || value === undefined ? '' : String(value));
    }
  }

  const commit = (raw: string) => {
    setText(raw);
    if (raw === '' || raw === '-') {
      onChange(emptyValue);
      return;
    }
    const parsed = allowDecimal ? parseFloat(raw) : parseInt(raw, 10);
    if (Number.isNaN(parsed)) return;
    let clamped = parsed;
    if (typeof min === 'number' && clamped < min) clamped = min;
    if (typeof max === 'number' && clamped > max) clamped = max;
    onChange(clamped);
  };

  const handleBlur = () => {
    if (text === '' || text === '-') {
      setText(String(emptyValue));
    }
  };

  return (
    <TextField
      {...rest}
      type="number"
      value={text}
      onChange={(e) => commit(e.target.value)}
      onBlur={handleBlur}
      slotProps={{
        ...(slotProps ?? {}),
        htmlInput: {
          ...(slotProps?.htmlInput ?? {}),
          inputMode: allowDecimal ? 'decimal' : 'numeric',
          ...(typeof min === 'number' ? { min } : {}),
          ...(typeof max === 'number' ? { max } : {}),
        },
      }}
    />
  );
};

export default NumberField;
