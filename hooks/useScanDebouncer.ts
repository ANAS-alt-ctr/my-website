
import { useCallback, useRef } from 'react';

interface UseScanDebouncerProps {
  onScan: (barcode: string) => void;
  debounceTime?: number;
}

export const useScanDebouncer = ({ onScan, debounceTime = 1000 }: UseScanDebouncerProps) => {
  const lastScanTime = useRef<number>(0);
  const lastScannedCode = useRef<string | null>(null);

  const processScan = useCallback((barcode: string) => {
    const now = Date.now();
    const normalizedCode = barcode.trim();

    // Prevent duplicates if scanned within the debounce window
    if (
      normalizedCode === lastScannedCode.current &&
      now - lastScanTime.current < debounceTime
    ) {
      console.log('Duplicate scan ignored:', normalizedCode);
      return;
    }

    lastScanTime.current = now;
    lastScannedCode.current = normalizedCode;
    
    // Trigger the callback
    onScan(normalizedCode);
  }, [onScan, debounceTime]);

  return { processScan };
};
