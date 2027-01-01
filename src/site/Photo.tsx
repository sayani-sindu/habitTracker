/** Free photos (CC0). Where each came from is listed in public/photos/SOURCES.md. */
export function Photo({ name, alt, className }: { name: string; alt: string; className?: string }) {
  return <img className={className ? `photo ${className}` : 'photo'} src={`/photos/${name}.webp`} width={960} height={640} loading="lazy" alt={alt} />;
}
