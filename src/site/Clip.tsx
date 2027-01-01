import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

type Props = { name: string; label: string; frame: 'window' | 'phone' };

/** A silent recording of the real app, remade by `npm run clips`. Plays only while it is on screen. */
export function Clip({ name, label, frame }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const stopped = useRef(false); // by the visitor, so scrolling does not start it again
  const [width, height] = frame === 'window' ? [1120, 680] : [390, 720];

  useEffect(() => {
    const el = video.current!;
    el.muted = true; // React does not set this early enough for iPhones to allow playing
    stopped.current = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let visible = false;
    let retry: ReturnType<typeof setTimeout>;
    // Safari refuses while the page is still loading, so try a few more times. In low power mode
    // it always refuses, and the still picture stays.
    const start = (tries: number) => {
      if (!visible || stopped.current) return;
      el.play().catch(() => {
        if (tries > 1) retry = setTimeout(() => start(tries - 1), 400);
      });
    };
    const watcher = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(retry);
        visible = entry!.isIntersecting;
        if (visible) start(6);
        else el.pause();
      },
      { threshold: 0.3 },
    );
    watcher.observe(el);
    return () => {
      clearTimeout(retry);
      watcher.disconnect();
    };
  }, []);

  return (
    <div className="clip" data-frame={frame}>
      <video
        ref={video}
        src={`/clips/${name}.mp4`}
        poster={`/clips/${name}.jpg`}
        width={width}
        height={height}
        muted
        loop
        playsInline
        preload="none"
        aria-label={label}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button
        type="button"
        aria-label={playing ? 'Pause video' : 'Play video'}
        onClick={() => {
          stopped.current = playing;
          if (playing) video.current!.pause();
          else void video.current!.play();
        }}
      >
        {playing ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}
      </button>
    </div>
  );
}
