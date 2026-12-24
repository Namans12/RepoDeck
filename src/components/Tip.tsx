type TipProps = {
  /** Where the label sits, and which of its ends lines up with the control. */
  side: "above-start" | "above-end" | "below" | "below-end";
  children: string;
};

/** A hover label. Its parent needs the has-tip class and its own accessible name. */
export const Tip = ({ side, children }: TipProps) => (
  <span className={`tip tip--${side}`} aria-hidden="true">
    {children}
    {/* One curve that runs into the label's border, so there is no visible join. */}
    <svg className="tip__arrow" viewBox="0 0 24 10">
      <path className="tip__arrow-fill" d="M0 10V9C6 9 8.5 1 12 1S18 9 24 9V10Z" />
      <path className="tip__arrow-line" d="M0 9C6 9 8.5 1 12 1S18 9 24 9" />
    </svg>
  </span>
);
