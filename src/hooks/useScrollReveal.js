
import { useEffect, useRef, useState } from 'react';

export default function useScrollReveal({
  threshold = 0.45,
  rootMargin = '0px 0px -40px 0px',
} = {}) {
  const elementRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const element = elementRef.current;

    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      {
        threshold,
        rootMargin,
      }
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, [threshold, rootMargin]);

  return {
    ref: elementRef,
    isVisible,
  };
}
