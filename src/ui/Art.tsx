/** A rendered picture from public/art. They are all kept for use offline. */
export const artUrl = (name: string): string => `${import.meta.env.BASE_URL}art/${name}.webp`;
export const Art = ({ name, eager, className = '', alt = '' }: { name: string; eager?: boolean; className?: string; alt?: string }) => (
  <img className={`render ${className}`} src={artUrl(name)} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false}
    onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
);
