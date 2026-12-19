import { useCallback, useEffect, useRef, useState } from 'react';

export function useToast() {
  const [message, setMessage] = useState('');
  const timerRef = useRef(null);

  const showToast = useCallback((text) => {
    setMessage(text);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setMessage(''), 3200);
  }, []);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  return { toast: message, showToast };
}
