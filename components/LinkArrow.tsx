/** A drawn arrow keeps Safari from switching the link symbol to Apple Color Emoji. */
export default function LinkArrow() {
  return (
    <svg className="fv-link-arrow" aria-hidden="true" focusable="false" width="1em" height="1em"
      viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 16 16 4M5 4h11v11" />
    </svg>
  );
}
