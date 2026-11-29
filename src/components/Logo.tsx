export default function Logo({ size = 28 }: { size?: number }) {
  return (<svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#2F5BEA" /><path d="M8 8h6M8 8v6M24 24h-6M24 24v-6" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" fill="none" /><path d="M11.5 16.5l3 3 6-6.5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>);
}
