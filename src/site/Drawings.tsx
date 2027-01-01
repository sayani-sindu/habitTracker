/** Small flat drawings for the signed-out pages. They are decoration, so screen readers skip them. */
type Props = { className?: string };

/** Sits on top of a card, with its tail hanging over the edge. Opens its eyes when something is ticked. */
export function Cat({ awake }: { awake: boolean }) {
  return (
    <svg className="cat" data-awake={awake} viewBox="0 0 170 124" aria-hidden>
      <path className="cat-tail" d="M136 78c20 0 22 14 18 26s-16 12-18 3" fill="none" stroke="#d98a1c" strokeWidth="11" strokeLinecap="round" />
      <path d="M18 88c-3-32 26-50 68-50 40 0 62 20 60 50z" fill="#ef9f27" />
      <path d="M92 39v13M107 42v12M121 48v11" stroke="#d98a1c" strokeWidth="6" strokeLinecap="round" />
      <path d="M22 40l2-28 21 15zM54 27l20-15 3 28z" fill="#ef9f27" />
      <path d="M28 30l1-10 8 6zM62 26l8-6 1 10z" fill="#f7cf95" />
      <ellipse cx="49" cy="49" rx="30" ry="26" fill="#ef9f27" />
      <ellipse cx="49" cy="59" rx="15" ry="10" fill="#fff3dc" />
      <path d="M45 53h8l-4 4z" fill="#712b13" />
      <path d="M49 57c0 5-6 6-8 3M49 57c0 5 6 6 8 3" fill="none" stroke="#712b13" strokeWidth="2" strokeLinecap="round" />
      <g className="cat-asleep" fill="none" stroke="#712b13" strokeWidth="2.5" strokeLinecap="round">
        <path d="M30 47c3 4 8 4 11 0M57 47c3 4 8 4 11 0" />
      </g>
      <g className="cat-awake" fill="#712b13"><circle cx="36" cy="46" r="4" /><circle cx="62" cy="46" r="4" /></g>
      <ellipse cx="36" cy="85" rx="12" ry="6" fill="#fff3dc" />
      <ellipse cx="64" cy="85" rx="12" ry="6" fill="#fff3dc" />
    </svg>
  );
}

export function Plant({ className }: Props) {
  return (
    <svg className={className} viewBox="0 0 120 160" aria-hidden>
      <path d="M60 108C58 70 62 50 60 24" fill="none" stroke="#0f6e56" strokeWidth="5" strokeLinecap="round" />
      <path d="M60 62C30 62 16 46 14 24c26 0 44 12 46 38z" fill="#1d9e75" />
      <path d="M60 48c2-24 18-36 42-38 0 24-14 38-42 38z" fill="#5dbd9b" />
      <path d="M60 92c-22 2-38-8-44-26 24-4 40 6 44 26z" fill="#5dbd9b" />
      <path d="M60 84c4-22 20-30 44-28-4 20-18 30-44 28z" fill="#1d9e75" />
      <path d="M28 104h64l-8 50a6 6 0 0 1-6 5H42a6 6 0 0 1-6-5z" fill="#d85a30" />
      <rect x="22" y="98" width="76" height="16" rx="6" fill="#e8784f" />
    </svg>
  );
}

export function Mug({ className }: Props) {
  return (
    <svg className={className} viewBox="0 0 120 120" aria-hidden>
      <g className="steam" fill="none" stroke="#e3b9a6" strokeWidth="5" strokeLinecap="round">
        <path d="M42 36c-6-8 6-12 0-22" /><path d="M64 36c-6-8 6-12 0-22" />
      </g>
      <path d="M84 58h10a15 15 0 0 1 0 32H82" fill="none" stroke="#993556" strokeWidth="9" />
      <path d="M18 48h70v44a22 22 0 0 1-22 22H40a22 22 0 0 1-22-22z" fill="#b94a6d" />
      <path d="M18 48h70v10H18z" fill="#993556" />
      <path d="M43 84l8 8 15-17" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Clock({ className }: Props) {
  return (
    <svg className={className} viewBox="0 0 120 130" aria-hidden>
      <path d="M34 108l-10 16M86 108l10 16" stroke="#3c3489" strokeWidth="8" strokeLinecap="round" />
      <path d="M14 44a20 20 0 0 1 30-24zM106 44a20 20 0 0 0-30-24z" fill="#ef9f27" />
      <circle cx="60" cy="70" r="46" fill="#7f77dd" />
      <circle cx="60" cy="70" r="34" fill="#fff" />
      <path d="M60 50v21l14 9" fill="none" stroke="#3c3489" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Notebook({ className }: Props) {
  return (
    <svg className={className} viewBox="0 0 130 130" aria-hidden>
      <g transform="rotate(-9 65 65)">
        <rect x="26" y="14" width="82" height="102" rx="9" fill="#72243e" />
        <rect x="22" y="10" width="82" height="102" rx="9" fill="#993556" />
        <rect x="40" y="28" width="48" height="24" rx="5" fill="#fbeaf0" />
        <g stroke="#f3d3de" strokeWidth="5" strokeLinecap="round"><path d="M15 28h14M15 46h14M15 64h14M15 82h14M15 98h14" /></g>
      </g>
      <g transform="rotate(32 100 70)">
        <path d="M94 24h13v68l-6.500 14L94 92z" fill="#ef9f27" /><path d="M94 92h13l-6.500 14z" fill="#faeeda" /><path d="M94 24h13v10H94z" fill="#d85a30" />
      </g>
    </svg>
  );
}

export function Laptop({ className }: Props) {
  return (
    <svg className={className} viewBox="0 0 180 120" aria-hidden>
      <rect x="28" y="8" width="124" height="86" rx="9" fill="#0c447c" />
      <rect x="36" y="16" width="108" height="70" rx="4" fill="#fff" />
      <g fill="#185fa5"><rect x="46" y="27" width="11" height="11" rx="3" /><rect x="46" y="46" width="11" height="11" rx="3" /></g>
      <rect x="46" y="65" width="11" height="11" rx="3" fill="none" stroke="#185fa5" strokeWidth="2.500" />
      <g stroke="#b9d5ef" strokeWidth="6" strokeLinecap="round"><path d="M68 32h58M68 51h42M68 70h50" /></g>
      <path d="M10 94h160v6a12 12 0 0 1-12 12H22a12 12 0 0 1-12-12z" fill="#185fa5" />
    </svg>
  );
}

/** Rolling ground that runs into the next section. */
export function Hills() {
  return (
    <svg className="hills" viewBox="0 0 1440 320" preserveAspectRatio="none" aria-hidden>
      <path d="M0 120C180 20 340 40 520 130s360 90 520 0 280-90 400-20v210H0z" fill="#fbe6c8" />
      <path d="M0 210c160-70 330-60 480 0s330 50 500-20 320-70 460 0v130H0z" fill="#f6d5cb" />
      <path d="M0 270c220-60 420-40 660 0s520 20 780-30v80H0z" fill="#e1f5ee" />
    </svg>
  );
}
