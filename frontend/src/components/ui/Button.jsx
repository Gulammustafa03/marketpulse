export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  type = 'button',
  ...props
}) {
  const variants = {
    primary: 'bg-[#111318] text-white hover:bg-[#232732] border border-[#111318]',
    gold: 'bg-[#B47B2B] text-white hover:bg-[#9D6A23] border border-[#B47B2B]',
    outline:
      'bg-white text-[#111318] border border-[#E4E1D8] hover:border-[#C9C3B4] hover:bg-[#FAF9F6]',
    ghost: 'bg-transparent text-[#5B616E] hover:text-[#111318] hover:bg-[#F0EEE8] border border-transparent',
    danger: 'bg-[#B91C1C] text-white hover:bg-[#991B1B] border border-[#B91C1C]',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-sm',
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
