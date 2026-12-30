'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Heart, Search, User } from 'lucide-react';
import { useCartStore } from '@/store/cart';
import { useWishlistStore } from '@/store/wishlist';
import { useAuthStore } from '@/store/auth';
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';
import { cn } from '@/lib/utils';
import type { Category } from '@/types';

const ANNOUNCEMENT = 'Miễn phí vận chuyển toàn quốc cho đơn từ 1.500.000đ. Đổi trả trong 14 ngày.';

const navLink = 'text-[13px] text-(--tn-fg-2) hover:text-(--tn-fg-1) transition-colors duration-fast';
const iconBtn =
  'relative w-9 h-9 rounded-circle flex items-center justify-center text-(--tn-fg-1) hover:bg-(--tn-bg-elevated) transition-colors duration-fast';

function NavLink({ href, label }: Readonly<{ href: string; label: string }>) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={cn(navLink, 'whitespace-nowrap', active && 'text-(--tn-fg-1) underline underline-offset-[6px] decoration-1')}
    >
      {label}
    </Link>
  );
}

/** "Giỏ" with its count in a ring, the way a bag tag reads. */
function BagLink({ count }: Readonly<{ count: number }>) {
  return (
    <Link
      href="/gio-hang"
      aria-label={`Giỏ hàng, ${count} sản phẩm`}
      className="inline-flex items-center gap-2 text-[13px] text-(--tn-fg-1) whitespace-nowrap"
    >
      Giỏ
      <span
        className={cn(
          'min-w-6 h-6 px-1.5 rounded-pill border flex items-center justify-center font-mono text-[10.5px] leading-none transition-colors duration-fast',
          count > 0
            ? 'bg-(--tn-fg-1) border-(--tn-fg-1) text-(--tn-bg-surface)'
            : 'border-(--tn-border-strong) text-(--tn-fg-2)'
        )}
      >
        {count > 99 ? '99+' : count}
      </span>
    </Link>
  );
}

interface HeaderProps {
  categories: Category[];
}

const Header: React.FC<HeaderProps> = ({ categories }) => {
  const pathname = usePathname();
  const cartCount = useCartStore((s) => s.items.reduce((total, item) => total + item.quantity, 0));
  const wishlistCount = useWishlistStore((s) => s.items.length);
  const user = useAuthStore((s) => s.user);
  const [menuOpen, setMenuOpen] = useState(false);
  const isHome = pathname === '/';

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
  const accountHref = '/tai-khoan';

  return (
    <>
      {/* The home stage owns the whole first screen, so the notice sits on every other page. */}
      {!isHome ? (
        <p className="text-eyebrow text-center text-(--tn-fg-2) border-b border-(--tn-border) px-4 py-2.5 leading-[1.5]">
          {ANNOUNCEMENT}
        </p>
      ) : null}

      <header
        className="sticky top-0 z-40 bg-(--tn-bg-page) md:bg-(--tn-bg-page)/90 md:backdrop-blur-md"
        style={{ viewTransitionName: 'site-header' }}
      >
        {/* Desktop */}
        <div className="hidden md:grid grid-cols-[auto_1fr_auto] items-center gap-8 h-(--tn-header-h) px-10">
          <Link href="/" aria-label="Thiên Nga, trang chủ" className="shrink-0">
            <span className="font-brand text-[21px] tracking-[0.2em] text-(--tn-fg-1) select-none">
              THIÊN NGA
            </span>
          </Link>

          <nav className="flex items-center justify-center gap-7 min-w-0 overflow-hidden" aria-label="Danh mục">
            {categories.slice(0, 5).map((c) => (
              <NavLink key={c.slug} href={`/danh-muc/${c.slug}`} label={c.name} />
            ))}
            <Link
              href="/danh-muc"
              aria-current={pathname === '/danh-muc' ? 'page' : undefined}
              className={cn(
                navLink,
                'whitespace-nowrap',
                pathname === '/danh-muc' && 'text-(--tn-fg-1) underline underline-offset-[6px] decoration-1'
              )}
            >
              Tất cả danh mục
            </Link>
          </nav>

          <div className="flex items-center justify-end gap-1">
            <Link href="/tim-kiem" className={iconBtn} aria-label="Tìm kiếm">
              <Search className="w-[18px] h-[18px]" strokeWidth={1.5} aria-hidden />
            </Link>
            <Link href="/yeu-thich" className={iconBtn} aria-label={`Danh sách yêu thích, ${wishlistCount} sản phẩm`}>
              <Heart className="w-[18px] h-[18px]" strokeWidth={1.5} aria-hidden />
              {wishlistCount > 0 ? (
                <span className="absolute top-1 right-0.5 min-w-3.5 h-3.5 px-0.5 rounded-pill bg-(--tn-fg-1) text-(--tn-bg-surface) font-mono text-[8.5px] leading-none flex items-center justify-center">
                  {wishlistCount > 99 ? '99+' : wishlistCount}
                </span>
              ) : null}
            </Link>
            <Link href={accountHref} className={iconBtn} aria-label={user ? 'Tài khoản' : 'Đăng nhập'}>
              <User className="w-[18px] h-[18px]" strokeWidth={1.5} aria-hidden />
            </Link>
            <span className="ml-3">
              <BagLink count={cartCount} />
            </span>
          </div>
        </div>

        {/* Mobile bar */}
        <div className="md:hidden flex items-center justify-between h-(--tn-header-h) px-5">
          <Link href="/" aria-label="Thiên Nga, trang chủ">
            <span className="font-brand text-[18px] tracking-[0.2em] text-(--tn-fg-1)">THIÊN NGA</span>
          </Link>
          <div className="flex items-center gap-5">
            <BagLink count={cartCount} />
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="text-[13px] text-(--tn-fg-1) py-2 -my-2 min-w-[44px] text-right"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
            >
              {menuOpen ? 'Đóng' : 'Menu'}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {menuOpen ? (
          <>
            <button
              type="button"
              aria-label="Đóng menu"
              className="md:hidden fixed inset-0 top-(--tn-header-h) z-30 bg-(--tn-fg-1)/25"
              onClick={closeMenu}
            />
            <nav
              id="mobile-menu"
              aria-label="Menu"
              className="md:hidden absolute left-0 right-0 top-full z-40 bg-(--tn-bg-page) border-t border-(--tn-border) px-5 pt-4 pb-8 max-h-[75dvh] overflow-y-auto tn-fade-in"
            >
              <ul>
                {categories.map((c) => (
                  <li key={c.slug}>
                    <Link
                      href={`/danh-muc/${c.slug}`}
                      onClick={closeMenu}
                      className="block font-display font-medium text-[30px] leading-[1.25] text-(--tn-fg-1) py-1.5"
                    >
                      {c.name}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    href="/danh-muc"
                    onClick={closeMenu}
                    className="block font-display font-medium italic text-[30px] leading-[1.25] text-(--tn-fg-2) py-1.5"
                  >
                    Tất cả danh mục
                  </Link>
                </li>
              </ul>
              <div className="grid grid-cols-2 gap-x-4 gap-y-3 mt-7 pt-6 border-t border-(--tn-border) text-[14px] text-(--tn-fg-1)">
                <Link href="/tim-kiem" onClick={closeMenu}>Tìm kiếm</Link>
                <Link href="/yeu-thich" onClick={closeMenu}>
                  Yêu thích{wishlistCount > 0 ? ` (${wishlistCount})` : ''}
                </Link>
                <Link href={accountHref} onClick={closeMenu}>
                  {user ? `Tài khoản: ${user.name}` : 'Đăng nhập'}
                </Link>
                <Link href="/theo-doi-don-hang" onClick={closeMenu}>Theo dõi đơn hàng</Link>
              </div>
            </nav>
          </>
        ) : null}
      </header>
    </>
  );
};

export default Header;
