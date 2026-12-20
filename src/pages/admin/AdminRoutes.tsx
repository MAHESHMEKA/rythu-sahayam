import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminDashboardPage } from './AdminDashboardPage';
import { AdminDatabasePage } from './AdminDatabasePage';
import { AdminHealthPage } from './AdminHealthPage';
import { AdminLogsPage } from './AdminLogsPage';
import { AdminSchemesPage } from './AdminSchemesPage';
import { AdminSourcesPage } from './AdminSourcesPage';
import { AdminTranslationsPage } from './AdminTranslationsPage';
import { AdminUpdatesPage } from './AdminUpdatesPage';
import { AdminUsersPage } from './AdminUsersPage';
import { AdminVersionsPage } from './AdminVersionsPage';

export function AdminRoutes() {
  return (
    <Routes>
      <Route index element={<AdminDashboardPage />} />
      <Route path="schemes" element={<AdminSchemesPage />} />
      <Route path="schemes/new" element={<AdminSchemesPage />} />
      <Route path="updates" element={<AdminUpdatesPage />} />
      <Route path="translations" element={<AdminTranslationsPage />} />
      <Route path="glossary" element={<AdminTranslationsPage />} />
      <Route path="sources" element={<AdminSourcesPage />} />
      <Route path="versions" element={<AdminVersionsPage />} />
      <Route path="users" element={<AdminUsersPage />} />
      <Route path="logs" element={<AdminLogsPage />} />
      <Route path="health" element={<AdminHealthPage />} />
      <Route path="database" element={<AdminDatabasePage />} />
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
}

export default AdminRoutes;
