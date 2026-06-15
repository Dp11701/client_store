'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCartStore } from '@/store/cart';
import { useWishlistStore } from '@/store/wishlist';
import { useAuthStore } from '@/store/auth';
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';
import { cn } from '@/lib/utils';
import type { Category } from '@/types';

function SearchIcon() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
        d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
    </svg>
  );
}

function BagIcon() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
        d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
  );
}

function HamburgerIcon({ open }: Readonly<{ open: boolean }>) {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      {open ? (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
      ) : (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 6h16M4 12h16M4 18h16" />
      )}
    </svg>
  );
}

const iconBtn =
  'relative p-2 rounded-circle hover:bg-(--tn-bg-elevated) transition-colors duration-fast text-(--tn-fg-1)';

function NavLink({
  href,
  label,
  onNavigate,
}: Readonly<{ href: string; label: string; onNavigate?: () => void }>) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'text-[13px] transition-colors duration-fast tracking-[0.02em]',
        active
          ? 'text-(--tn-primary) font-medium'
          : 'text-(--tn-fg-1) hover:text-(--tn-primary)'
      )}
    >
      {label}
    </Link>
  );
}

function Badge({ count, variant }: Readonly<{ count: number; variant: 'cart' | 'wishlist' }>) {
  if (count <= 0) return null;
  return (
    <span
      className={cn(
        'absolute -top-0.5 -right-0.5 min-w-4.5 h-4.5 text-white text-[10px] font-bold',
        'rounded-circle flex items-center justify-center px-0.75',
        variant === 'cart' ? 'bg-(--tn-primary)' : 'bg-(--tn-danger)'
      )}
    >
      {count > 99 ? '99+' : count}
    </span>
  );
}

interface HeaderProps {
  categories: Category[];
}

const Header: React.FC<HeaderProps> = ({ categories }) => {
  const pathname = usePathname();
  const cartCount = useCartStore((s) =>
    s.items.reduce((total, item) => total + item.quantity, 0)
  );
  const wishlistCount = useWishlistStore((s) => s.items.length);
  const user = useAuthStore((s) => s.user);
  const [menuOpen, setMenuOpen] = useState(false);

  useBodyScrollLock(menuOpen);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-40 bg-(--tn-bg-surface)" style={{ viewTransitionName: 'site-header' }}>
      <div className="bg-(--tn-fg-1) text-white text-center py-2 px-4
                      text-[11px] font-medium tracking-[0.14em] uppercase">
        Miễn phí vận chuyển toàn quốc cho đơn từ 1.500.000đ · Đổi trả 14 ngày
      </div>

      {/* Desktop */}
      <div className="hidden md:grid grid-cols-[1fr_auto_1fr] items-center
                      px-12 py-5 border-b border-(--tn-border)">
        <nav className="flex items-center gap-7">
          {categories.map((c) => (
            <NavLink key={c.slug} href={`/danh-muc/${c.slug}`} label={c.name} />
          ))}
        </nav>

        <Link href="/" className="px-8" aria-label="Thiên Nga — Trang chủ">
          <span className="font-brand text-[28px] tracking-[0.18em] text-(--tn-fg-1) select-none">
            THIÊN NGA
          </span>
        </Link>

        <div className="flex items-center justify-end gap-1">
          <Link
            href="/danh-muc"
            className={cn(
              'text-[13px] transition-colors duration-fast tracking-[0.02em] mr-6',
              pathname === '/danh-muc'
                ? 'text-(--tn-primary) font-medium'
                : 'text-(--tn-fg-1) hover:text-(--tn-primary)'
            )}
          >
            Tất cả danh mục
          </Link>

          <Link href="/tim-kiem" className={iconBtn} aria-label="Tìm kiếm">
            <SearchIcon />
          </Link>
          <Link href="/yeu-thich" className={iconBtn} aria-label="Danh sách yêu thích">
            <HeartIcon />
            <Badge count={wishlistCount} variant="wishlist" />
          </Link>
          <Link href="/gio-hang" className={iconBtn} aria-label="Giỏ hàng">
            <BagIcon />
            <Badge count={cartCount} variant="cart" />
          </Link>
          <Link
            href={user ? '/tai-khoan' : '/dang-nhap'}
            className={iconBtn}
            aria-label={user ? 'Tài khoản' : 'Đăng nhập'}
          >
            <UserIcon />
          </Link>
        </div>
      </div>

      {/* Mobile bar */}
      <div className="md:hidden relative flex items-center justify-between
                      px-4 h-12 border-b border-(--tn-border)">
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className={iconBtn}
          aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
          aria-expanded={menuOpen}
        >
          <HamburgerIcon open={menuOpen} />
        </button>

        <Link href="/" className="absolute left-1/2 -translate-x-1/2" aria-label="Trang chủ">
          <span className="font-brand text-[22px] tracking-[0.18em] text-(--tn-fg-1)">
            THIÊN NGA
          </span>
        </Link>

        <div className="flex items-center gap-0.5">
          <Link href="/tim-kiem" className={iconBtn} aria-label="Tìm kiếm">
            <SearchIcon />
          </Link>
          <Link href="/yeu-thich" className={iconBtn} aria-label="Yêu thích">
            <HeartIcon />
            <Badge count={wishlistCount} variant="wishlist" />
          </Link>
          <Link href="/gio-hang" className={iconBtn} aria-label="Giỏ hàng">
            <BagIcon />
            <Badge count={cartCount} variant="cart" />
          </Link>
        </div>
      </div>

      {/* Mobile menu + backdrop */}
      {menuOpen && (
        <>
          <button
            type="button"
            aria-label="Đóng menu"
            className="md:hidden fixed inset-0 top-12 z-30 bg-black/40"
            onClick={closeMenu}
          />
          <nav
            className="md:hidden relative z-40 bg-(--tn-bg-surface) border-b border-(--tn-border)
                       px-4 py-6 flex flex-col gap-1 max-h-[70vh] overflow-y-auto tn-fade-in"
          >
            {categories.map((c) => (
              <Link
                key={c.slug}
                href={`/danh-muc/${c.slug}`}
                onClick={closeMenu}
                className="text-[15px] font-medium text-(--tn-fg-1) py-3
                           hover:text-(--tn-primary) transition-colors
                           border-b border-(--tn-border)"
              >
                {c.name}
              </Link>
            ))}
            <Link
              href="/danh-muc"
              onClick={closeMenu}
              className="text-[15px] font-medium text-(--tn-fg-1) py-3
                         hover:text-(--tn-primary) transition-colors
                         border-b border-(--tn-border)"
            >
              Tất cả danh mục
            </Link>
            <Link
              href={user ? '/tai-khoan' : '/dang-nhap'}
              onClick={closeMenu}
              className="text-[15px] font-medium text-(--tn-primary) py-3"
            >
              {user ? `Tài khoản — ${user.name}` : 'Đăng nhập'}
            </Link>
          </nav>
        </>
      )}
    </header>
  );
};

export default Header;
