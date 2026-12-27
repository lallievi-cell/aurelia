/** Original miniature objects for the six player destinations. */
const art={
 campus:<>
  <path fill="#51d7a2" d="M2 32 24 21 46 32V36L24 47 2 36Z"/>
  <path fill="#fff3cd" d="M7 16 26 8 40 14V31L21 40 7 33Z"/>
  <path fill="#8bd6eb" d="M21 23 40 14V31L21 40Z"/>
  <path fill="#ff8053" d="M4 15 26 5 43 13 21 24Z"/>
  <path stroke="#ffe595" strokeWidth="3" d="m11 15 15-7 9 4"/>
  <path fill="#27849d" d="M12 35V25L18 28V38M25 26l11-5v5l-11 5Z"/>
  <path fill="#fff" d="M17 16V4h11v12l-5 3Z"/>
  <path stroke="#27a59e" strokeWidth="3" d="M22.5 8v6m-3-3h6"/>
 </>,
 contracts:<g transform="rotate(-10 24 24)">
  <rect x="7" y="6" width="31" height="38" rx="5" fill="#ec8a48"/>
  <rect x="10" y="9" width="25" height="31" rx="3" fill="#fffbdf"/>
  <path fill="#62ceee" d="M14 12V6h5a4 4 0 0 1 8 0h4v6Z"/>
  <path stroke="#588cac" d="M15 18h14m-14 5h9m-9 5h5"/>
  <path fill="#ffcf44" d="m22 35 1-7 15-14q5-2 6 5L29 34Z"/>
  <path fill="#f97366" d="m35 17 4-4q6 0 6 6l-4 4Z"/>
  <path fill="#ffecc6" d="m22 35 1-7 6 6Z"/>
 </g>,
 research:<g transform="rotate(10 24 24)">
  <path fill="#eaffff" d="M17 8h14v11l12 18q3 7-5 7H10q-8 0-5-7l12-18Z"/>
  <path fill="#4edecd" d="M14 26q6-5 13-1l7 1 8 12q2 5-5 5H11q-7 0-5-5Z"/>
  <path fill="#92f988" stroke="none" d="M11 37q12-8 23-5l5 8H10Z"/>
  <rect x="13" y="4" width="22" height="7" rx="3" fill="#72cae8"/>
  <path stroke="white" strokeWidth="3" d="m18 27-6 10"/>
  <circle cx="25" cy="31" r="3" fill="#fff" stroke="none"/>
  <circle cx="39" cy="14" r="4" fill="#92f988"/><circle cx="7" cy="20" r="3" fill="#7cf6ec"/>
 </g>,
 tech:<>
  <path fill="#afa2ff" d="m20 3 8 0 2 6 4 2 6-2 5 7-5 5v6l5 5-5 7-6-2-4 2-2 6h-8l-2-6-4-2-6 2-5-7 5-5v-6l-5-5 5-7 6 2 4-2Z"/>
  <circle cx="24" cy="24" r="13" fill="#725cc2"/>
  <path fill="#ffda57" d="M26 6 12 27h10l-2 15 16-23H26Z"/>
  <path stroke="#fff9cd" d="m19 22 4-6"/>
 </>,
 staff:<>
  <path fill="#5ed5ca" d="M4 43v-7q1-11 20-11t20 11v7Z"/>
  <path fill="#fff" d="m12 29 5 14h14l5-14-6-3H18Z"/>
  <path fill="#f47e58" d="m21 32 3-3 3 3-1 4 2 7h-8l2-7Z"/>
  <rect x="10" y="6" width="28" height="25" rx="12" fill="#ffbe86"/>
  <path fill="#824635" d="M10 19Q3 7 15 5q9-7 18 0 10 1 5 15l-6-8q-8 5-18 2Z"/>
  <path fill="none" d="M17 19v2m13-2v2m-9 4q3 3 6 0"/>
 </>,
 finance:<>
  <path fill="#6eefae" d="M3 13 37 4l8 24-34 9Z"/>
  <path fill="none" stroke="#159c83" d="M10 16 34 10l4 14-24 7Z"/>
  <circle cx="24" cy="20" r="7" fill="#fff4b1"/>
  <path fill="#ee993f" d="M5 31h22v11q-11 5-22 0Zm0 6q11 5 22 0"/>
  <ellipse cx="16" cy="31" rx="11" ry="5" fill="#ffd652"/>
  <circle cx="34" cy="33" r="11" fill="#ffcf45"/>
  <path fill="none" stroke="#b65d25" d="M38 28q-8-3-8 5t8 5m-10-6h8m-8 3h7"/>
 </>,
};
export function CampusBadge({name}:{name:keyof typeof art}){
 return <svg className="atelier-icon campus-badge" viewBox="0 0 48 48" aria-hidden="true" focusable="false" stroke="#12374b" strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round" fill="none">{art[name]}</svg>;
}
