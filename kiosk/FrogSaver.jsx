import React from 'react';
export function FrogSaver({label,onDismiss}){
 return <button type="button" className="frog-saver" onClick={onDismiss} aria-label={label}>
  <span className="frog-travel" aria-hidden="true">
   <svg className="frog-hop" viewBox="0 0 100 80" fill="none">
    <ellipse cx="50" cy="69" rx="30" ry="4" fill="#0b2119" opacity=".5"/>
    <path d="M29 45C17 45 9 55 13 63C16 69 24 66 30 62M71 45C83 45 91 55 87 63C84 69 76 66 70 62" stroke="#8fbc83" strokeWidth="8" strokeLinecap="round"/>
    <path d="M23 46C21 33 27 22 38 20C42 16 58 16 62 20C73 22 79 33 77 46C76 57 66 65 50 65C34 65 24 57 23 46Z" fill="#9acb89"/>
    <circle cx="34" cy="23" r="13" fill="#9acb89"/><circle cx="66" cy="23" r="13" fill="#9acb89"/>
    <circle cx="34" cy="23" r="7" fill="#e3efd5"/><circle cx="66" cy="23" r="7" fill="#e3efd5"/>
    <circle cx="35" cy="24" r="3.2" fill="#163d32"/><circle cx="65" cy="24" r="3.2" fill="#163d32"/>
    <path d="M40 43Q50 49 60 43" stroke="#315d42" strokeWidth="2.8" strokeLinecap="round"/>
    <path d="M35 56L28 65M65 56L72 65" stroke="#c5dda9" strokeWidth="5" strokeLinecap="round"/>
   </svg>
   <span className="frog-caption">{label}</span>
  </span>
 </button>
}
