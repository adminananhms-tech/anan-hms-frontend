/**
 * File: useDebounce.ts
 *
 * Purpose:
 * Provides a React custom hook to debounce rapidly changing values (such as search queries
 * or filter inputs) by a configurable millisecond delay.
 *
 * Why this file exists:
 * Triggering asynchronous HTTP requests and heavy React state reconciliation on every
 * single keystroke pegs the CPU, creates unnecessary garbage collection pauses, and leads to
 * race conditions with out-of-order network responses. By debouncing value updates, the UI
 * remains smooth, responsive, and keeps CPU utilization low.
 *
 * Important:
 * - Automatically cancels previous pending timer timeouts whenever value or delay changes.
 * - Safely cleans up on component unmount to prevent state leaks.
 *
 * Related features:
 * - Patient search, Billing invoices filter, Audit logs trail, Lab catalog lookup, Notifications log.
 */

import { useState, useEffect } from "react";

/**
 * Function: useDebounce
 *
 * Why:
 * Reduces CPU load and prevents main thread blocking by delaying value propagation
 * until user has stopped typing for the specified delay period.
 *
 * Business rule:
 * Clinical and administrative search inputs must avoid flooding the backend with transient requests.
 *
 * Important / Constraints:
 * - Default delay is 300ms. Future developers should not reduce this below 150ms to ensure
 *   proper event loop breathing room on low-power mobile CPU cores.
 */
export function useDebounce<T>(value: T, delay: number = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}
