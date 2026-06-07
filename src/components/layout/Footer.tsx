'use client';

import React from 'react';
import Link from 'next/link';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';

// ── Footer nav columns ───────────────────────────────────────────────────────
const NAV_COLUMNS = [
  {
    heading: 'Mua sắm',
    links: [
      { label: 'Đầm công sở', href: '/danh-muc/dam-cong-so' },
      { label: 'Áo công sở', href: '/danh-muc/ao-cong-so' },
      { label: 'Vest & Blazer', href: '/danh-muc/vest' },
      { label: 'Phụ kiện', href: '/danh-muc/phu-kien' },
      { label: 'Hàng mới về', href: '/tim-kiem?tag=M%E1%BB%9Bi+v%E1%BB%81' },
      { label: 'Sale', href: '/tim-kiem?tag=Sale' },
    ],
  },
  {
    heading: 'Hỗ trợ',
    links: [
      { label: 'Liên hệ', href: '/lien-he' },
      { label: 'Chính sách giao hàng', href: '/chinh-sach-giao-hang' },
      { label: 'Chính sách đổi trả', href: '/doi-tra' },
      { label: 'Câu hỏi thường gặp', href: '/faq' },
      { label: 'Hướng dẫn chọn size', href: '/size-guide' },
      { label: 'Theo dõi đơn hàng', href: '/theo-doi-don-hang' },
    ],
  },
  {
    heading: 'Về Thiên Nga',
    links: [
      { label: 'Câu chuyện', href: '/ve-chung-toi' },
      { label: 'Bộ sưu tập', href: '/danh-muc/dam-cong-so' },
      { label: 'Lookbook', href: '/lookbook' },
      { label: 'Nhật ký', href: '/nhat-ky' },
      { label: 'Showroom', href: '/showroom' },
      { label: 'Hợp tác', href: '/hop-tac' },
    ],
  },
  {
    heading: 'Pháp lý',
    links: [
      { label: 'Điều khoản dịch vụ', href: '/dieu-khoan' },
      { label: 'Chính sách bảo mật', href: '/bao-mat' },
      { label: 'Chính sách cookie', href: '/cookie' },
      { label: 'Quy chế hoạt động', href: '/quy-che' },
    ],
  },
] as const;

// ── Social icons ─────────────────────────────────────────────────────────────
const SOCIALS = [
  {
    label: 'Facebook',
    href: 'https://facebook.com',
    icon: (
      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
      </svg>
    ),
  },
  {
    label: 'Instagram',
    href: 'https://instagram.com',
    icon: (
      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
        <path d="M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12c0 3.259.014 3.668.072 4.948.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24c3.259 0 3.668-.014 4.948-.072 1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.689.072-4.948 0-3.259-.014-3.667-.072-4.947-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.259 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678c-3.405 0-6.162 2.76-6.162 6.162 0 3.405 2.76 6.162 6.162 6.162 3.405 0 6.162-2.76 6.162-6.162 0-3.405-2.76-6.162-6.162-6.162zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm7.846-10.405c0 .795-.646 1.44-1.44 1.44-.795 0-1.44-.646-1.44-1.44 0-.794.646-1.439 1.44-1.439.793-.001 1.44.645 1.44 1.439z" />
      </svg>
    ),
  },
  {
    label: 'YouTube',
    href: 'https://youtube.com',
    icon: (
      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
        <path d="M23.495 6.205a3.007 3.007 0 0 0-2.088-2.088c-1.87-.501-9.396-.501-9.396-.501s-7.507-.01-9.396.501A3.007 3.007 0 0 0 .527 6.205a31.247 31.247 0 0 0-.522 5.805 31.247 31.247 0 0 0 .522 5.783 3.007 3.007 0 0 0 2.088 2.088c1.868.502 9.396.502 9.396.502s7.506 0 9.396-.502a3.007 3.007 0 0 0 2.088-2.088 31.247 31.247 0 0 0 .5-5.783 31.247 31.247 0 0 0-.5-5.805zM9.609 15.601V8.408l6.264 3.602z" />
      </svg>
    ),
  },
] as const;

// ── Component ─────────────────────────────────────────────────────────────────
const Footer: React.FC = () => {
  const [email, setEmail] = React.useState('');
  const [subscribed, setSubscribed] = React.useState(false);

  const handleSubscribe = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      setEmail('');
    }
  };

  return (
    <footer className="bg-[var(--tn-fg-1)] text-white">

      {/* ── Newsletter section ─────────────────────────────────────────── */}
      <div className="bg-[var(--tn-bg-page)] text-[var(--tn-fg-1)] py-16 px-6 md:px-12">
        <div className="max-w-xl mx-auto text-center">
          <p className="text-eyebrow text-[var(--tn-fg-2)] mb-4">MAISON LETTER</p>
          <h2 className="font-display italic text-[40px] text-[var(--tn-fg-1)] leading-tight mb-4">
            Không bao giờ bỏ lỡ cơ hội
          </h2>
          <p className="text-[16px] text-[var(--tn-fg-2)] mb-8 leading-relaxed">
            Đăng ký nhận thông tin về bộ sưu tập mới, đợt ưu đãi đặc biệt và
            những câu chuyện từ phía sau sân khấu thời trang.
          </p>

          {subscribed ? (
            <p className="text-[var(--tn-success)] font-medium text-[15px]">
              ✓ Cảm ơn bạn đã đăng ký! Chúng tôi sẽ liên lạc sớm.
            </p>
          ) : (
            <form
              onSubmit={handleSubscribe}
              className="flex flex-col sm:flex-row gap-2 max-w-md mx-auto"
            >
              <Input
                type="email"
                placeholder="Email của bạn"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                aria-label="Địa chỉ email"
                className="flex-1 min-h-[44px]"
              />
              <Button type="submit" variant="primary" className="min-h-[44px] sm:px-8">
                Đăng ký
              </Button>
            </form>
          )}
        </div>
      </div>

      {/* ── Main footer ────────────────────────────────────────────────── */}
      <div className="px-6 md:px-12 pt-16 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr_1fr_1fr] gap-10 mb-16">

          {/* Brand column */}
          <div>
            <div className="font-brand text-[26px] tracking-[0.18em] text-white mb-4 select-none">
              THIÊN NGA
            </div>
            <p className="text-[13px] text-white/60 leading-relaxed mb-6 max-w-[240px]">
              Thương hiệu thời trang công sở phân khúc premium dành cho phụ nữ
              hiện đại. Chế tác thủ công tại Hà Nội.
            </p>
            {/* Social icons */}
            <div className="flex gap-3">
              {SOCIALS.map(({ label, href, icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="w-8 h-8 rounded-circle border border-white/20
                             flex items-center justify-center
                             text-white/60 hover:text-white hover:border-white/50
                             transition-all duration-fast"
                >
                  {icon}
                </a>
              ))}
            </div>
          </div>

          {/* Nav columns */}
          {NAV_COLUMNS.map((col) => (
            <div key={col.heading}>
              <h3 className="text-[11px] font-semibold mb-5 uppercase tracking-[0.18em] text-white/40">
                {col.heading}
              </h3>
              <ul className="space-y-3">
                {col.links.map(({ label, href }) => (
                  <li key={label}>
                    <Link
                      href={href}
                      className="text-[13px] text-white/60 hover:text-white transition-colors duration-fast"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom strip */}
        <div className="border-t border-white/10 pt-8 flex flex-col md:flex-row
                        items-center justify-between gap-4">
          <p className="text-[11px] text-white/35 tracking-[0.06em]">
            © 2026 Thiên Nga Store. Bảo lưu mọi quyền.
          </p>
          <p className="text-[11px] text-white/35 tracking-[0.12em] uppercase">
            VISA · MASTERCARD · MOMO · ZALOPAY · COD
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
