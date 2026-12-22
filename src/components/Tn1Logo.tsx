import React from 'react';

/** The collective's official wordmark, redrawn as vector: solid for small sizes, outline for large ones. */
export const Tn1Logo: React.FC<{ outline?: boolean; className?: string }> = ({ outline = false, className }) =>
  outline ? (
    <svg viewBox="0 0 2000 371" className={className} fill="none" stroke="currentColor" strokeWidth="14" aria-hidden="true">
      <path d="M7 7H778L1228 212V7H1809V289H1993V364H1221L771 157V364H190V85H7ZM423 85H568V289H423ZM1431 85H1577V289H1431Z" />
    </svg>
  ) : (
    <svg viewBox="0 0 1898 314" className={className} fill="currentColor" fillRule="evenodd" aria-hidden="true">
      <path d="M0 0H731L1191 211V0H1719V275H1898V314H1172L708 98V314H180V39H0ZM369 39V275H549V39ZM1350 39V275H1530V39Z" />
    </svg>
  );
