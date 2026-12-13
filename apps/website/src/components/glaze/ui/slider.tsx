'use client';
import {
  Slider as Root,
  SliderControl,
  SliderTrack,
  SliderIndicator,
  SliderThumb,
} from '@ui-sdk/react/slider';

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (value: number) => string;
  onValueChange: (value: number) => void;
}

export function Slider({ label, format, ...props }: SliderProps) {
  const display = format(props.value);
  return (
    <Root<number> className="control" aria-label={label} {...props}>
      <span className="type-label">{label}</span>
      <span className="control__value type-caption">{display}</span>
      <SliderControl className="slider">
        <SliderTrack className="slider-track">
          <SliderIndicator className="slider-fill glaze-sm glaze-sm-x" />
          <SliderThumb
            className="slider-thumb glaze-sm"
            aria-label={label}
            aria-valuetext={display}
          />
        </SliderTrack>
      </SliderControl>
    </Root>
  );
}
