import { expect, afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

interface CustomDomMatchers<R = unknown> {
  toBeInTheDocument(): R;
  toHaveClass(...classNames: string[]): R;
  toHaveValue(expected: string | number | string[]): R;
}

declare module 'vitest' {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  interface Assertion<T = any> extends CustomDomMatchers<T> {}
  interface AsymmetricMatchersContaining extends CustomDomMatchers {}
}

expect.extend({
  toBeInTheDocument(received: unknown) {
    const pass =
      received instanceof Node &&
      Boolean(received.ownerDocument?.body.contains(received));
    return {
      pass,
      message: () =>
        pass
          ? 'Expected element not to be in the document'
          : 'Expected element to be in the document',
    };
  },
  toHaveClass(received: unknown, ...classNames: string[]) {
    if (!(received instanceof Element)) {
      return {
        pass: false,
        message: () => `Expected a DOM Element, received ${String(received)}`,
      };
    }
    const missing = classNames.filter((cls) => !received.classList.contains(cls));
    const pass = missing.length === 0;
    return {
      pass,
      message: () =>
        pass
          ? `Expected element not to have class(es): ${classNames.join(', ')}`
          : `Expected element to have class(es): ${missing.join(', ')} (actual: "${received.className}")`,
    };
  },
  toHaveValue(received: unknown, expected: string | number | string[]) {
    if (
      !(
        received instanceof HTMLInputElement ||
        received instanceof HTMLTextAreaElement ||
        received instanceof HTMLSelectElement
      )
    ) {
      return {
        pass: false,
        message: () => `Expected a form element, received ${String(received)}`,
      };
    }
    const actual =
      received instanceof HTMLInputElement && received.type === 'number'
        ? Number(received.value)
        : received.value;
    const pass = actual === expected || String(actual) === String(expected);
    return {
      pass,
      message: () =>
        pass
          ? `Expected element not to have value ${String(expected)}`
          : `Expected element to have value ${String(expected)}, received ${String(actual)}`,
    };
  },
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

globalThis.fetch = vi.fn();

class MockIntersectionObserver {
  constructor() {}
  observe() {}
  unobserve() {}
  disconnect() {}
}

Object.defineProperty(window, 'IntersectionObserver', {
  writable: true,
  value: MockIntersectionObserver,
});
