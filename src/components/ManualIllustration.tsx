// 用两种投影画机身和键盘，让图版随纸本、夜读主题一起换墨色。
export function ManualIllustration() {
  return (
    <svg className="manual-art" viewBox="0 0 520 382" aria-hidden="true" fill="none"
      stroke="var(--ink)" strokeLinejoin="round" strokeLinecap="round" strokeWidth="2">
      <defs>
        <pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse">
          <path strokeWidth="1" d="M0 5 5 0" />
        </pattern>
        <pattern id="keys" width="13" height="12" patternUnits="userSpaceOnUse">
          <rect width="10" height="9" x="1" y="1" rx="1" fill="var(--surface)" strokeWidth="1.3" />
        </pattern>
      </defs>
      <g stroke="var(--line-strong)" strokeWidth="1">
        <circle cx="260" cy="181" r="166" strokeDasharray="3 5" />
        <circle cx="260" cy="181" r="144" />
        <path d="M260 4v368M12 181h496M40 277l376-171M104 108l380 169" strokeDasharray="8 5" />
        {[36, 484].map(x => <path key={x} d={`M${x} 36h-8 16m-8-8v16M${x} 344h-8 16m-8-8v16`} />)}
      </g>
      <circle cx="361" cy="117" r="89" fill="var(--seal)" stroke="none" />
      <path d="m66 302 166 64 229-92-176-58z" fill="url(#hatch)" opacity=".35" stroke="none" />
      <g fill="var(--bg-2)">
        <path d="m139 214 120-47 139 41v40l-113 48-146-43z" />
        <path d="m139 214 146 42 113-48-146-40z" fill="var(--surface)" />
        <path d="m285 256 113-48v40l-113 48z" fill="url(#hatch)" />
        <path d="m178 216 12-38 145-3 12 38-80 33z" />
        <path d="m142 75 111-42q5-2 11 0l108 32q6 2 6 9v104q0 7-5 10l-83 43z" fill="var(--surface)" />
        <path d="m292 115 86-45v108q0 7-5 10l-83 43z" />
        <path d="m292 115 86-45v108q0 7-5 10l-83 43z" fill="url(#hatch)" opacity=".55" />
        <path d="m300 109 28-14v116l-28 14z" />
        {Array.from({length: 11}, (_, i) => <path key={i} d={`M337 ${105+i*5}l32-16`} />)}
      </g>
      <g transform="matrix(1 .29 0 1 132 68)">
        <rect width="170" height="131" rx="10" fill="var(--surface)" />
        <rect x="11" y="11" width="148" height="96" rx="12" fill="var(--bg-2)" />
        <rect x="17" y="17" width="136" height="84" rx="9" fill="var(--ink)" />
        <g fill="var(--surface)" stroke="none">
          <path d="M59 34h23v23H59zM59 61h23v22H59zM86 61h23v22H86z" />
          <path fill="var(--seal)" d="M86 34h23v23H86z" />
          <path d="M96 38h3v8h4l-6 6-6-6h5z" />
        </g>
        <path d="M15 118h19m4 0h4m88 0h5" />
        <rect x="142" y="113" width="13" height="9" rx="1" fill="var(--seal)" />
        <path d="M17 150h20v8H17zM87 153h58m-8 5h7" strokeWidth="3" />
      </g>
      <path d="M143 234c-72-20-78 14-37 22M398 235c73 4 64 35 23 33-34-2-35 12-42 24" />
      <g transform="matrix(1 .29 -.85 .54 110 252)">
        <rect width="180" height="78" rx="4" y="10" x="9" fill="var(--ink)" />
        <rect width="180" height="78" rx="4" fill="var(--bg-2)" />
        <path d="M7 7h166v64H7z" fill="var(--ink)" />
        <path d="M9 9h162v60H9z" fill="url(#keys)" />
        <path d="M44 59h74v9H44z" fill="var(--surface)" />
        <path d="M141 35h28v12h-28z" fill="var(--seal)" />
      </g>
      <g transform="rotate(32 363 308)">
        <rect x="344" y="284" width="38" height="53" rx="16" fill="var(--ink)" />
        <rect x="342" y="281" width="38" height="51" rx="15" fill="var(--surface)" />
        <path d="M342 301h38m-19-20v20" />
      </g>
    </svg>
  );
}
