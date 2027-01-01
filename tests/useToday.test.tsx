import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useToday } from '../src/hooks/useToday';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

it('changes at midnight while the app stays open, and again the next night', () => {
  vi.setSystemTime(new Date(2027, 0, 1, 23, 59, 50));
  const { result } = renderHook(() => useToday());
  expect(result.current).toBe('2027-01-01');
  act(() => { vi.advanceTimersByTime(11_000); });
  expect(result.current).toBe('2027-01-02');
  act(() => { vi.advanceTimersByTime(24 * 3600_000); });
  expect(result.current).toBe('2027-01-03');
});

it('catches up when the app returns from the background', () => {
  vi.setSystemTime(new Date(2027, 0, 1, 12));
  const { result } = renderHook(() => useToday());
  vi.setSystemTime(new Date(2027, 0, 4, 9)); // timers were paused
  act(() => { document.dispatchEvent(new Event('visibilitychange')); });
  expect(result.current).toBe('2027-01-04');
});
