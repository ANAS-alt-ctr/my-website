
import { useEffect, useRef } from 'react';

interface UsePhysicalScannerProps {
  onScan: (barcode: string) => void;
  maxInterKeyLatency?: number; // ms allowed between keystrokes (scanner is usually <20ms)
  isEnabled?: boolean;
}

export const usePhysicalScanner = ({
  onScan,
  maxInterKeyLatency = 50, // 50ms is distinctively faster than human typing
  isEnabled = true
}: UsePhysicalScannerProps) => {
  const buffer = useRef<string>('');
  const lastKeyTime = useRef<number>(0);

  useEffect(() => {
    if (!isEnabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const now = Date.now();
      const timeSinceLastKey = now - lastKeyTime.current;

      // Logic: If the gap between keys is too long, it's likely manual typing.
      // Reset the buffer to ensure we don't capture mixed input.
      if (buffer.current.length > 0 && timeSinceLastKey > maxInterKeyLatency) {
        buffer.current = '';
      }

      lastKeyTime.current = now;

      // Handle Enter Key (End of barcode)
      if (e.key === 'Enter') {
        if (buffer.current.length > 0) {
          // It was a rapid sequence ending in Enter -> Barcode
          const code = buffer.current;
          buffer.current = '';
          
          // Prevent default to stop form submissions if focus is on an input
          // e.preventDefault(); 
          // Note: We might allow default if we want standard behavior, 
          // but usually for a global scanner listener we want to hijack it.
          e.preventDefault();
          onScan(code);
        }
        return;
      }

      // Ignore non-character keys (Shift, Ctrl, etc.) or if modifier keys are pressed
      if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;

      // Append char to buffer
      buffer.current += e.key;
    };

    // Attach to window to catch input anywhere
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onScan, maxInterKeyLatency, isEnabled]);
};
