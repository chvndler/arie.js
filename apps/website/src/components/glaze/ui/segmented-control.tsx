'use client';
import {
  SegmentedControl as Root,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/react/segmented-control';

export function SegmentedControl({
  labelId,
  value,
  onChange,
  options,
}: {
  labelId: string;
  value: number;
  onChange: (value: number) => void;
  options: readonly { label: string; value: number }[];
}) {
  return (
    <Root
      className="segmented"
      aria-labelledby={labelId}
      value={String(value)}
      onValueChange={next => {
        if (next !== null) onChange(Number(next));
      }}
    >
      <SegmentedControlIndicator className="segment-indicator glaze-sm" />
      {options.map(option => (
        <SegmentedControlItem key={option.value} value={String(option.value)}>
          {option.label}
        </SegmentedControlItem>
      ))}
    </Root>
  );
}
