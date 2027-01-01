import 'react';

declare module 'react' {
  // Lets a style pass numbers to the CSS, such as the order of an animation.
  interface CSSProperties {
    '--i'?: number;
  }
}
