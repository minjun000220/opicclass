export default function Logo({ size = 28, wordmark = true, className = '' }) {
  return (
    <span className={`logo ${className}`}>
      <img src="/logo.svg" width={size} height={size} alt="" />
      {wordmark && (
        <span className="logo-word" style={{ fontSize: size * 0.68 }}>
          <b>OPIc</b><span>IsGood</span>
        </span>
      )}
    </span>
  );
}
