import { useEffect, useState } from "react";

/**
 * Returns a debounced version of a value.
 * Useful for search inputs so you don't trigger expensive work on every keystroke.
 */
export default function useDebouncedValue(value, delayMs = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);

  return debounced;
}