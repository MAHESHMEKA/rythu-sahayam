import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  ChevronDown,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Search,
  Shield,
  Sprout,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { SHOW_AUTH_AND_ADMIN_PORTALS } from '../../config/env';
import { useAuth } from '../../context';
import { useTranslation } from '../../localization';
import {
  Button,
  Input,
  LanguageSelector,
  Modal,
  VoiceSearchButton,
  VoiceSearchStatus,
} from '../ui';
import { useVoiceSearch } from '../../hooks/useVoiceSearch';

export function Navbar() {
  const { t } = useTranslation();
  const { session, isAuthenticated, isAdminStaff, signOut } = useAuth();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');

  const accountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        accountRef.current &&
        !accountRef.current.contains(event.target as Node)
      ) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const navLinks = [
    { to: '/', label: t('nav.home'), end: true },
    { to: '/schemes', label: t('nav.exploreSchemes') },
    { to: '/eligibility', label: t('nav.checkEligibility') },
    { to: '/disaster', label: t('nav.disasterAssistance') },
    { to: '/how-to-apply', label: t('nav.howToApply') },
    { to: '/about', label: t('nav.aboutUs') },
  ];

  const handleQuickSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = quickQuery.trim();
    setSearchModalOpen(false);
    setMobileMenuOpen(false);
    navigate(
      trimmed ? `/schemes?q=${encodeURIComponent(trimmed)}` : '/schemes'
    );
  };

  const modalVoice = useVoiceSearch({
    onTranscript: (transcript, isFinal) => {
      setQuickQuery(transcript);
      if (isFinal && transcript.trim()) {
        setSearchModalOpen(false);
        setMobileMenuOpen(false);
        navigate(`/schemes?q=${encodeURIComponent(transcript.trim())}`);
      }
    },
  });

  const handleSignOut = async () => {
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
    await signOut();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-xs border-b border-[#E5E0D5] shadow-[0_1px_3px_rgba(22,30,24,0.04)]">
      <div className="rs-container h-[72px] flex items-center justify-between gap-4">
        {/* Brand Emblem + Bilingual Subtitle */}
        <Link
          to="/"
          className="flex items-center gap-2.5 shrink-0 min-h-[44px] rounded-lg no-underline"
        >
          <span className="h-10 w-10 rounded-[10px] bg-[#0E4D24] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Sprout className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="font-display font-bold text-[15px] sm:text-[17px] text-[#161E18]">
              {t('brand.name')}
            </span>
            <span className="text-[10.5px] sm:text-[11px] font-medium text-[#59645C]">
              {t('brand.subtitle')}
            </span>
          </span>
        </Link>

        {/* Desktop Center Navigation */}
        <nav
          aria-label="Primary Navigation"
          className="hidden xl:flex items-center gap-1 2xl:gap-1.5"
        >
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                [
                  'h-10 px-3 rounded-[9px] inline-flex items-center text-[13.5px] font-semibold transition-colors whitespace-nowrap',
                  isActive
                    ? 'bg-[#EEFBF3] text-[#0E4D24] font-bold'
                    : 'text-[#3B463E] hover:bg-[#F5F1E8] hover:text-[#0E4D24]',
                ].join(' ')
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Desktop Right Controls */}
        <div className="hidden lg:flex items-center gap-2 shrink-0">
          <LanguageSelector />

          <button
            type="button"
            onClick={() => setSearchModalOpen(true)}
            aria-label={t('common.search')}
            className="h-[42px] w-[42px] rounded-[10px] border border-[#CFC8B8] bg-white text-[#161E18] hover:bg-[#F5F1E8] inline-flex items-center justify-center cursor-pointer transition-colors"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </button>

          <Link
            to="/schemes"
            className="h-[42px] px-4 rounded-[10px] bg-[#E6A817] hover:bg-[#D4980E] text-[#161E18] text-[13.5px] font-bold inline-flex items-center justify-center transition-colors shadow-xs whitespace-nowrap"
          >
            {t('nav.findSchemes')}
          </Link>

          {/* Account / Login / Admin Dropdown (temporarily hidden via SHOW_AUTH_AND_ADMIN_PORTALS) */}
          {SHOW_AUTH_AND_ADMIN_PORTALS && (
          <div className="relative" ref={accountRef}>
            <button
              type="button"
              onClick={() => setAccountMenuOpen((prev) => !prev)}
              aria-expanded={accountMenuOpen}
              aria-haspopup="menu"
              className="min-h-[44px] px-3 rounded-[10px] border border-[#CFC8B8] bg-white hover:bg-[#F5F1E8] text-sm font-semibold text-[#161E18] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <User className="h-4 w-4 text-[#0E4D24]" aria-hidden="true" />
              <span className="max-w-[100px] truncate hidden 2xl:inline">
                {isAuthenticated
                  ? session?.profile.display_name.split(' ')[0]
                  : t('nav.account')}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-[#59645C]" aria-hidden="true" />
            </button>

            {accountMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-60 rounded-[12px] border border-[#E5E0D5] bg-white shadow-[0_14px_32px_rgba(22,30,24,0.14)] py-1.5 z-50"
              >
                {isAuthenticated && session ? (
                  <>
                    <div className="px-4 py-2.5 border-b border-[#EFEAE0]">
                      <p className="text-sm font-bold text-[#161E18] truncate">
                        {session.profile.display_name}
                      </p>
                      <p className="text-xs text-[#59645C] capitalize">
                        {session.role.replace('_', ' ')}
                      </p>
                    </div>
                    <Link
                      role="menuitem"
                      to="/dashboard"
                      onClick={() => setAccountMenuOpen(false)}
                      className="min-h-[44px] px-4 flex items-center gap-2.5 text-sm font-medium text-[#161E18] hover:bg-[#F5F1E8]"
                    >
                      <LayoutDashboard className="h-4 w-4 text-[#0E4D24]" aria-hidden="true" />
                      {t('nav.dashboard')}
                    </Link>
                    <Link
                      role="menuitem"
                      to="/saved"
                      onClick={() => setAccountMenuOpen(false)}
                      className="min-h-[44px] px-4 flex items-center gap-2.5 text-sm font-medium text-[#161E18] hover:bg-[#F5F1E8]"
                    >
                      <Bookmark className="h-4 w-4 text-[#0E4D24]" aria-hidden="true" />
                      {t('nav.savedSchemes')}
                    </Link>
                    <Link
                      role="menuitem"
                      to="/profile"
                      onClick={() => setAccountMenuOpen(false)}
                      className="min-h-[44px] px-4 flex items-center gap-2.5 text-sm font-medium text-[#161E18] hover:bg-[#F5F1E8]"
                    >
                      <User className="h-4 w-4 text-[#0E4D24]" aria-hidden="true" />
                      {t('nav.profile')}
                    </Link>
                    {isAdminStaff && (
                      <Link
                        role="menuitem"
                        to="/admin"
                        onClick={() => setAccountMenuOpen(false)}
                        className="min-h-[44px] px-4 flex items-center gap-2.5 text-sm font-semibold text-[#0E4D24] hover:bg-[#EEFBF3]"
                      >
                        <Shield className="h-4 w-4" aria-hidden="true" />
                        {t('nav.adminPortal')}
                      </Link>
                    )}
                    <div className="my-1 border-t border-[#EFEAE0]" />
                    <button
                      role="menuitem"
                      type="button"
                      onClick={() => void handleSignOut()}
                      className="w-full min-h-[44px] px-4 flex items-center gap-2.5 text-sm font-medium text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer text-left"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      {t('nav.signOut')}
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      role="menuitem"
                      to="/login"
                      onClick={() => setAccountMenuOpen(false)}
                      className="min-h-[44px] px-4 flex items-center gap-2.5 text-sm font-semibold text-[#161E18] hover:bg-[#F5F1E8]"
                    >
                      <LogIn className="h-4 w-4 text-[#0E4D24]" aria-hidden="true" />
                      {t('nav.signIn')}
                    </Link>
                    <Link
                      role="menuitem"
                      to="/register"
                      onClick={() => setAccountMenuOpen(false)}
                      className="min-h-[44px] px-4 flex items-center gap-2.5 text-sm font-medium text-[#161E18] hover:bg-[#F5F1E8]"
                    >
                      <UserPlus className="h-4 w-4 text-[#0E4D24]" aria-hidden="true" />
                      {t('nav.register')}
                    </Link>
                    <div className="my-1 border-t border-[#EFEAE0]" />
                    <Link
                      role="menuitem"
                      to="/admin/login"
                      onClick={() => setAccountMenuOpen(false)}
                      className="min-h-[44px] px-4 flex items-center gap-2.5 text-sm font-medium text-[#434E46] hover:bg-[#F5F1E8]"
                    >
                      <Shield className="h-4 w-4 text-[#0E4D24]" aria-hidden="true" />
                      {t('nav.adminPortal')}
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>
          )}
        </div>

        {/* Mobile Menu Trigger (visible below xl so nav links stay spacious) */}
        <div className="flex items-center gap-2 xl:hidden">
          <button
            type="button"
            onClick={() => setSearchModalOpen(true)}
            aria-label={t('common.search')}
            className="lg:hidden min-h-[44px] min-w-[44px] rounded-[10px] border border-[#CFC8B8] bg-white text-[#161E18] inline-flex items-center justify-center cursor-pointer"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={
              mobileMenuOpen ? t('nav.menuClose') : t('nav.menuOpen')
            }
            className="min-h-[44px] min-w-[44px] rounded-[10px] border border-[#CFC8B8] bg-white text-[#161E18] hover:bg-[#F5F1E8] inline-flex items-center justify-center cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile 1-Tap Language Strip (always accessible without opening menu) */}
      <div className="lg:hidden border-t border-[#EFEAE0] bg-[#FBF9F5]">
        <div className="rs-container py-1.5 flex items-center justify-between gap-2">
          <LanguageSelector fullWidth />
        </div>
      </div>

      {/* Mobile / Tablet Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="xl:hidden border-t border-[#E5E0D5] bg-white shadow-md">
          <div className="rs-container py-4 flex flex-col gap-3">
            <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
              {navLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    [
                      'min-h-[44px] px-3 rounded-[10px] flex items-center text-base font-semibold',
                      isActive
                        ? 'bg-[#EEFBF3] text-[#0E4D24]'
                        : 'text-[#161E18] hover:bg-[#F5F1E8]',
                    ].join(' ')
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            {SHOW_AUTH_AND_ADMIN_PORTALS && (
            <div className="pt-3 border-t border-[#EFEAE0] flex flex-col gap-2">
              {isAuthenticated && session ? (
                <>
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="min-h-[44px] px-3 rounded-[10px] flex items-center gap-2 text-sm font-semibold text-[#161E18] hover:bg-[#F5F1E8]"
                  >
                    <LayoutDashboard className="h-4 w-4 text-[#0E4D24]" aria-hidden="true" />
                    {t('nav.dashboard')} ({session.profile.display_name})
                  </Link>
                  <Link
                    to="/saved"
                    onClick={() => setMobileMenuOpen(false)}
                    className="min-h-[44px] px-3 rounded-[10px] flex items-center gap-2 text-sm font-semibold text-[#161E18] hover:bg-[#F5F1E8]"
                  >
                    <Bookmark className="h-4 w-4 text-[#0E4D24]" aria-hidden="true" />
                    {t('nav.savedSchemes')}
                  </Link>
                  <Link
                    to="/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className="min-h-[44px] px-3 rounded-[10px] flex items-center gap-2 text-sm font-semibold text-[#161E18] hover:bg-[#F5F1E8]"
                  >
                    <User className="h-4 w-4 text-[#0E4D24]" aria-hidden="true" />
                    {t('nav.profile')}
                  </Link>
                  {isAdminStaff && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="min-h-[44px] px-3 rounded-[10px] flex items-center gap-2 text-sm font-semibold text-[#0E4D24] bg-[#EEFBF3]"
                    >
                      <Shield className="h-4 w-4" aria-hidden="true" />
                      {t('nav.adminPortal')}
                    </Link>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    fullWidth
                    onClick={() => void handleSignOut()}
                  >
                    {t('nav.signOut')}
                  </Button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="min-h-[44px] rounded-[10px] border border-[#CFC8B8] flex items-center justify-center text-sm font-semibold text-[#161E18]"
                  >
                    {t('nav.signIn')}
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="min-h-[44px] rounded-[10px] bg-[#0E4D24] flex items-center justify-center text-sm font-semibold text-white"
                  >
                    {t('nav.register')}
                  </Link>
                </div>
              )}
              <Link
                to="/admin/login"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[44px] px-3 rounded-[10px] flex items-center gap-2 text-xs font-medium text-[#59645C] hover:bg-[#F5F1E8]"
              >
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                {t('nav.adminPortal')}
              </Link>
            </div>
            )}
          </div>
        </div>
      )}

      {/* Quick Search Modal */}
      <Modal
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
        title={t('nav.findSchemes')}
        size="sm"
      >
        <form onSubmit={handleQuickSearch} className="flex flex-col gap-3">
          <Input
            autoFocus
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            placeholder={t('nav.searchPlaceholder')}
            className="pr-14"
            leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
            rightSlot={
              <VoiceSearchButton
                isSupported={modalVoice.isSupported}
                isListening={modalVoice.isListening}
                onClick={modalVoice.toggleListening}
              />
            }
          />
          <VoiceSearchStatus
            isListening={modalVoice.isListening}
            voiceLang={modalVoice.voiceLang}
            interimText={modalVoice.interimText}
            errorMessage={modalVoice.errorMessage}
            canRequestPermission={modalVoice.canRequestPermission}
            onSwitchVoiceLang={modalVoice.switchVoiceLang}
            onStop={modalVoice.stopListening}
            onRetryPermission={modalVoice.requestAndRetry}
            onDismissError={modalVoice.clearError}
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSearchModalOpen(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button type="submit" variant="primary" size="sm">
              {t('common.search')}
            </Button>
          </div>
        </form>
      </Modal>
    </header>
  );
}
