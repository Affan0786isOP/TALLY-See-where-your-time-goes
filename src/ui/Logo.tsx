// Classic Tally (3.2): outlined lettering, strokes follow the ink colour in both themes.
export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 320 112" role="img" aria-label="Tally">
      <g fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 12V44 M20 86V100 M44 12V34.4 M44 76.4V100 M68 12V24.8 M68 66.8V100 M92 12V15.2 M92 57.2V100 M9 69.4L103 31.8" />
        <path d="M128 28H176 M152 28V84 M216 47V84 M238 19V84 M260 19V84 M278 47L294 82 M311 47L285 103" />
        <circle cx="197" cy="65.5" r="18.5" />
      </g>
    </svg>
  );
}
