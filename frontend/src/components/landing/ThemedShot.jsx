/**
 * Product screenshot in a soft frame.
 * Pass `darkSrc` to show a different image in dark mode (switched with CSS, so it is instant).
 * Without `darkSrc`, the same image is used in both themes.
 */
export default function ThemedShot({ src, darkSrc, alt, width, height, priority = false, className = '' }) {
  const common = {
    width,
    height,
    decoding: 'async',
    loading: priority ? 'eager' : 'lazy',
    fetchPriority: priority ? 'high' : 'auto',
    draggable: false,
  };

  return (
    <div className={`overflow-hidden rounded-2xl bg-surface shadow-pop ${className}`}>
      {darkSrc ? (
        <>
          <img {...common} src={src} alt={alt} className="block h-auto w-full dark:hidden" />
          <img {...common} src={darkSrc} alt={alt} className="hidden h-auto w-full dark:block" />
        </>
      ) : (
        <img {...common} src={src} alt={alt} className="block h-auto w-full" />
      )}
    </div>
  );
}