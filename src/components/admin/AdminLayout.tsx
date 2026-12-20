import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  BookOpen,
  Database,
  FileCheck2,
  FolderKanban,
  GitPullRequest,
  Globe,
  History,
  Languages,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context';
import { useTranslation } from '../../localization';
import type { UserRole } from '../../types';
import { StatusBadge, type BadgeTone } from '../ui';

const AdminShellContext = createContext<boolean>(false);

export interface AdminLayoutProps {
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  children?: ReactNode;
}

interface AdminNavItem {
  id: string;
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  isActive: (pathname: string, search: string) => boolean;
  adminOnly?: boolean;
}

function getRoleBadgeTone(role: UserRole): BadgeTone {
  switch (role) {
    case 'super_admin':
      return 'open';
    case 'admin':
      return 'amber';
    case 'scheme_editor':
      return 'info';
    default:
      return 'neutral';
  }
}

export function AdminLayout({
  title,
  subtitle,
  actions,
  children,
}: AdminLayoutProps) {
  const isAlreadyInsideShell = useContext(AdminShellContext);
  const { t } = useTranslation();
  const { profile, role, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  if (isAlreadyInsideShell) {
    return (
      <>
        {(title || actions) && (
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              {title && (
                <h1 className="text-2xl sm:text-3xl font-bold text-[#161E18] font-display">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="mt-1 text-sm sm:text-base text-[#434E46]">
                  {subtitle}
                </p>
              )}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </div>
        )}
        {children ?? <Outlet />}
      </>
    );
  }

  const navItems: AdminNavItem[] = [
    {
      id: 'overview',
      to: '/admin',
      label: t('admin.sidebar.overview'),
      icon: LayoutDashboard,
      isActive: (pathname) => pathname === '/admin' || pathname === '/admin/',
    },
    {
      id: 'schemes',
      to: '/admin/schemes',
      label: t('admin.sidebar.schemes'),
      icon: FolderKanban,
      isActive: (pathname, search) =>
        pathname === '/admin/schemes' && !search.includes('create=1'),
    },
    {
      id: 'newScheme',
      to: '/admin/schemes?create=1',
      label: t('admin.sidebar.newScheme'),
      icon: PlusCircle,
      isActive: (pathname, search) =>
        pathname === '/admin/schemes/new' ||
        (pathname === '/admin/schemes' && search.includes('create=1')),
    },
    {
      id: 'updates',
      to: '/admin/updates',
      label: t('admin.sidebar.pendingUpdates'),
      icon: GitPullRequest,
      isActive: (pathname) => pathname.startsWith('/admin/updates'),
    },
    {
      id: 'translations',
      to: '/admin/translations',
      label: t('admin.sidebar.translations'),
      icon: Languages,
      isActive: (pathname, search) =>
        pathname.startsWith('/admin/translations') &&
        !search.includes('tab=glossary'),
    },
    {
      id: 'glossary',
      to: '/admin/translations?tab=glossary',
      label: t('admin.sidebar.glossary'),
      icon: BookOpen,
      isActive: (pathname, search) =>
        pathname.startsWith('/admin/glossary') ||
        (pathname.startsWith('/admin/translations') &&
          search.includes('tab=glossary')),
    },
    {
      id: 'sources',
      to: '/admin/sources',
      label: t('admin.sidebar.sources'),
      icon: Globe,
      isActive: (pathname) => pathname.startsWith('/admin/sources'),
    },
    {
      id: 'versions',
      to: '/admin/versions',
      label: t('admin.sidebar.versions'),
      icon: History,
      isActive: (pathname) => pathname.startsWith('/admin/versions'),
    },
    {
      id: 'users',
      to: '/admin/users',
      label: t('admin.sidebar.users'),
      icon: Users,
      isActive: (pathname) => pathname.startsWith('/admin/users'),
      adminOnly: true,
    },
    {
      id: 'activityLogs',
      to: '/admin/logs',
      label: t('admin.sidebar.activityLogs'),
      icon: FileCheck2,
      isActive: (pathname) => pathname.startsWith('/admin/logs'),
    },
    {
      id: 'systemJobs',
      to: '/admin/health',
      label: t('admin.sidebar.systemJobs'),
      icon: Activity,
      isActive: (pathname) => pathname.startsWith('/admin/health'),
    },
    {
      id: 'healthDb',
      to: '/admin/database',
      label: t('admin.sidebar.healthDb'),
      icon: Database,
      isActive: (pathname) => pathname.startsWith('/admin/database'),
    },
  ];

  const roleLabel =
    role === 'scheme_editor' || role === 'admin' || role === 'super_admin'
      ? t(`admin.users.roles.${role}`)
      : role;

  const handleSignOut = async () => {
    setDrawerOpen(false);
    await signOut();
    navigate('/admin/login');
  };

  const renderSidebarContent = (onNavigate?: () => void) => (
    <div className="flex flex-col h-full">
      {/* Staff Identity & Role Badge */}
      <div className="p-4 border-b border-[#EFEAE0] bg-[#FBF9F5] rounded-t-[14px]">
        <div className="flex items-center gap-2.5">
          <span className="h-9 w-9 rounded-[10px] bg-[#0E4D24] text-white flex items-center justify-center shrink-0">
            <Shield className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#161E18] truncate">
              {profile?.display_name ?? t('admin.portalTitle')}
            </p>
            <p className="text-xs text-[#59645C] truncate">
              {t('admin.roleBadgeLabel')}
            </p>
          </div>
        </div>
        <div className="mt-3">
          <StatusBadge tone={getRoleBadgeTone(role)}>{roleLabel}</StatusBadge>
        </div>
      </div>

      {/* Navigation Links */}
      <nav
        aria-label="Admin Portal Navigation"
        className="flex-1 p-3 flex flex-col gap-1 overflow-y-auto"
      >
        {navItems
          .filter((item) => !item.adminOnly || role === 'admin' || role === 'super_admin')
          .map((item) => {
            const Icon = item.icon;
            const active = item.isActive(location.pathname, location.search);
            return (
              <Link
                key={item.id}
                to={item.to}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                className={[
                  'min-h-[44px] px-3 py-2 rounded-[10px] flex items-center gap-2.5 text-sm font-semibold transition-colors no-underline',
                  active
                    ? 'bg-[#0E4D24] text-white shadow-xs'
                    : 'text-[#161E18] hover:bg-[#F5F1E8]',
                ].join(' ')}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
      </nav>

      {/* Footer Actions: Back to Public Site + Sign Out */}
      <div className="p-3 border-t border-[#EFEAE0] flex flex-col gap-1.5">
        <Link
          to="/"
          onClick={onNavigate}
          className="min-h-[44px] px-3 rounded-[10px] flex items-center gap-2 text-sm font-semibold text-[#0E4D24] hover:bg-[#EEFBF3] no-underline"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t('admin.sidebar.backToPublic')}</span>
        </Link>
        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="min-h-[44px] px-3 rounded-[10px] flex items-center gap-2 text-sm font-semibold text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer text-left"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t('nav.signOut')}</span>
        </button>
      </div>
    </div>
  );

  return (
    <AdminShellContext.Provider value={true}>
      <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Mobile/Tablet Admin Bar */}
        <div className="lg:hidden mb-4 flex items-center justify-between gap-3 rounded-[14px] border border-[#E5E0D5] bg-white px-4 py-2.5 shadow-[0_2px_6px_rgba(22,30,24,0.05)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={t('nav.menuOpen')}
              aria-expanded={drawerOpen}
              className="min-h-[44px] min-w-[44px] -ml-1 rounded-[10px] border border-[#CFC8B8] bg-white text-[#161E18] hover:bg-[#F5F1E8] inline-flex items-center justify-center cursor-pointer shrink-0"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#161E18] truncate">
                {t('admin.portalTitle')}
              </p>
              <StatusBadge tone={getRoleBadgeTone(role)} className="mt-0.5">
                {roleLabel}
              </StatusBadge>
            </div>
          </div>

          <Link
            to="/"
            className="min-h-[44px] px-3 rounded-[10px] border border-[#CFC8B8] bg-white hover:bg-[#F5F1E8] text-xs font-semibold text-[#0E4D24] inline-flex items-center gap-1.5 shrink-0 no-underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{t('admin.sidebar.backToPublic')}</span>
          </Link>
        </div>

        {/* Mobile Drawer */}
        {drawerOpen && (
          <div
            className="fixed inset-0 z-50 lg:hidden flex bg-black/50 backdrop-blur-[1px]"
            onClick={(e) => {
              if (e.target === e.currentTarget) setDrawerOpen(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={t('admin.portalTitle')}
              className="w-72 max-w-[85vw] h-full bg-white border-r border-[#E5E0D5] shadow-xl flex flex-col"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-[#EFEAE0]">
                <span className="text-sm font-bold text-[#161E18]">
                  {t('admin.portalTitle')}
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label={t('nav.menuClose')}
                  className="min-h-[44px] min-w-[44px] -mr-2 rounded-lg text-[#434E46] hover:bg-[#F5F1E8] inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">
                {renderSidebarContent(() => setDrawerOpen(false))}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block w-64 shrink-0 sticky top-[92px] rounded-[14px] border border-[#E5E0D5] bg-white shadow-[0_2px_6px_rgba(22,30,24,0.05)]">
            {renderSidebarContent()}
          </aside>

          {/* Main Admin Workspace */}
          <div className="flex-1 min-w-0 w-full">
            {(title || actions) && (
              <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  {title && (
                    <h1 className="text-2xl sm:text-3xl font-bold text-[#161E18] font-display">
                      {title}
                    </h1>
                  )}
                  {subtitle && (
                    <p className="mt-1 text-sm sm:text-base text-[#434E46]">
                      {subtitle}
                    </p>
                  )}
                </div>
                {actions && (
                  <div className="flex flex-wrap items-center gap-2">
                    {actions}
                  </div>
                )}
              </div>
            )}
            {children ?? <Outlet />}
          </div>
        </div>
      </div>
    </AdminShellContext.Provider>
  );
}
