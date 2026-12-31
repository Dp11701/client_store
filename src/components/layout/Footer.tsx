'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import swan from '@/assets/brand/swan.png';
import { subscribeNewsletter } from '@/lib/api';
import { cn } from '@/lib/utils';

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

function isMailWarningMessage(message: string) {
  return (
    message.includes('chưa gửi') ||
    message.includes('mẫu') ||
    message.includes('MAIL_') ||
    message.includes('App Password') ||
    message.includes('thất bại')
  );
}

// ── Component ─────────────────────────────────────────────────────────────────
const Footer: React.FC = () => {
  const [email, setEmail] = React.useState('');
  const [status, setStatus] = React.useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = React.useState('');

  async function handleSubscribe(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;

    setStatus('loading');
    setMessage('');

    const result = await subscribeNewsletter(trimmed);

    if (!result.ok) {
      setStatus('error');
      setMessage(result.message);
      return;
    }

    setStatus('success');
    setEmail('');
    setMessage(
      result.emailSent
        ? 'Chúng tôi đã gửi email chào mừng kèm hàng mới & ưu đãi đến hộp thư của bạn. Nếu không thấy, hãy kiểm tra mục Spam.'
        : result.mailMessage ??
            'Đăng ký đã ghi nhận nhưng chưa gửi được email. Vui lòng thử lại sau.'
    );
  }

  return (
    <footer className="bg-[var(--tn-bg-page)] text-[var(--tn-fg-1)] border-t border-[var(--tn-border)]">

      {/* ── Newsletter section ─────────────────────────────────────────── */}
      <div className="py-16 md:py-20 px-5 md:px-10 border-b border-[var(--tn-border)]">
        <div className="max-w-[1400px] mx-auto"><div className="max-w-xl">
          <h2 className="font-display font-medium text-[34px] md:text-[44px] text-[var(--tn-fg-1)] leading-[1.12] mb-4">
            Không bỏ lỡ <em className="text-[var(--tn-fg-2)]">thiết kế mới</em>
          </h2>
          <p className="text-[15px] text-[var(--tn-fg-2)] mb-8 leading-relaxed max-w-[52ch]">
            Đăng ký nhận thông tin về bộ sưu tập mới, đợt ưu đãi đặc biệt và
            những câu chuyện từ phía sau sân khấu thời trang.
          </p>

          {status === 'success' ? (
            <div
              className={cn(
                'max-w-md rounded-button border px-5 py-4',
                isMailWarningMessage(message)
                  ? 'border-[var(--tn-border-strong)] bg-[var(--tn-bg-surface)]'
                  : 'border-[var(--tn-success)]/30 bg-[var(--tn-success)]/5'
              )}
            >
              <p
                className={cn(
                  'font-medium text-[15px] mb-1',
                  isMailWarningMessage(message) ? 'text-[var(--tn-fg-1)]' : 'text-[var(--tn-success)]'
                )}
              >
                {isMailWarningMessage(message)
                  ? 'Đã ghi nhận đăng ký, email chưa gửi được'
                  : 'Chào mừng đến Maison Letter'}
              </p>
              <p className="text-[14px] text-[var(--tn-fg-2)] leading-relaxed">{message}</p>
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="max-w-lg">
              <div
                className={cn(
                  'flex flex-col sm:flex-row sm:items-stretch gap-2 sm:gap-0',
                  'rounded-button border bg-[var(--tn-bg-surface)] overflow-hidden',
                  'transition-colors duration-fast',
                  status === 'error'
                    ? 'border-[var(--tn-danger)]'
                    : 'border-[var(--tn-border-strong)] focus-within:border-[var(--tn-fg-1)]'
                )}
              >
                <input
                  type="email"
                  placeholder="Email của bạn"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (status === 'error') setStatus('idle');
                  }}
                  required
                  disabled={status === 'loading'}
                  aria-label="Địa chỉ email"
                  aria-invalid={status === 'error'}
                  className={cn(
                    'flex-1 min-w-0 h-12 sm:h-[52px] px-4 sm:px-5',
                    'font-body text-[15px] text-[var(--tn-fg-1)] bg-transparent',
                    'placeholder:text-[var(--tn-fg-3)]',
                    'outline-none border-0',
                    'disabled:opacity-60'
                  )}
                />
                <button
                  type="submit"
                  disabled={status === 'loading'}
                  className={cn(
                    'h-12 sm:h-[52px] shrink-0 whitespace-nowrap',
                    'px-6 sm:px-8',
                    'bg-[var(--tn-primary)] text-white',
                    'font-body text-[13.5px] font-medium',
                    'transition-colors duration-fast',
                    'hover:bg-[var(--tn-primary-hover)] active:bg-[var(--tn-primary-press)]',
                    'disabled:opacity-60 disabled:cursor-not-allowed',
                    'sm:border-l sm:border-[var(--tn-border-strong)]'
                  )}
                >
                  {status === 'loading' ? 'Đang gửi…' : 'Đăng ký'}
                </button>
              </div>

              {status === 'error' && message ? (
                <p className="mt-3 text-[13px] text-[var(--tn-danger)]" role="alert">
                  {message}
                </p>
              ) : (
                <p className="mt-3 text-[12px] text-[var(--tn-fg-3)] leading-relaxed">
                  Nhận ngay email giới thiệu hàng mới &amp; ưu đãi sale. Không spam, hủy bất cứ lúc nào.
                </p>
              )}
            </form>
          )}
        </div></div>
      </div>

      {/* ── Main footer ────────────────────────────────────────────────── */}
      <div className="px-5 md:px-10 pt-14 pb-8">
        <div className="max-w-[1400px] mx-auto"><div className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr_1fr_1fr] gap-10 mb-16">

          {/* Brand column */}
          <div>
            <div className="flex items-center gap-3.5 mb-4 select-none">
              <Image src={swan} alt="" unoptimized className="h-[44px] w-auto" draggable={false} />
              <span className="font-brand text-[24px] tracking-[0.2em] text-[var(--tn-fg-1)]">THIÊN NGA</span>
            </div>
            <p className="text-[13px] text-[var(--tn-fg-2)] leading-relaxed mb-6 max-w-[260px]">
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
                  className="w-9 h-9 rounded-circle border border-[var(--tn-border-strong)]
                             flex items-center justify-center
                             text-[var(--tn-fg-2)] hover:text-[var(--tn-fg-1)] hover:border-[var(--tn-fg-1)]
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
              <h3 className="text-eyebrow mb-5 text-[var(--tn-fg-3)]">
                {col.heading}
              </h3>
              <ul className="space-y-3">
                {col.links.map(({ label, href }) => (
                  <li key={label}>
                    <Link
                      href={href}
                      className="text-[13px] text-[var(--tn-fg-2)] hover:text-[var(--tn-fg-1)] transition-colors duration-fast"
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
        <div className="border-t border-[var(--tn-border)] pt-7 flex flex-col md:flex-row
                        md:items-center justify-between gap-3">
          <p className="text-eyebrow text-[var(--tn-fg-3)]">
            © 2026 Thiên Nga Store. Bảo lưu mọi quyền.
          </p>
          <p className="text-eyebrow text-[var(--tn-fg-3)]">
            Visa / Mastercard / MoMo / ZaloPay / COD
          </p>
        </div></div>
      </div>
    </footer>
  );
};

export default Footer;
