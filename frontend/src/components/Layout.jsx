import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, FolderKanban, LogOut } from 'lucide-react';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <aside style={{
        width: 220, background: 'var(--surface)', borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column', padding: '1.5rem 1rem', gap: '0.5rem', flexShrink: 0
      }}>
        <div style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: '1.2rem', color: 'var(--accent)', marginBottom: '2rem' }}>
          ⬡ TaskFlow
        </div>
        {[
          { to: '/', icon: <LayoutDashboard size={16} />, label: 'Dashboard' },
          { to: '/projects', icon: <FolderKanban size={16} />, label: 'Projects' },
        ].map(({ to, icon, label }) => (
          <NavLink key={to} to={to} end={to === '/'} style={({ isActive }) => ({
            display: 'flex', alignItems: 'center', gap: '0.6rem', padding: '0.6rem 0.8rem',
            borderRadius: 8, textDecoration: 'none', fontSize: '0.9rem',
            background: isActive ? 'rgba(108,99,255,0.15)' : 'transparent',
            color: isActive ? 'var(--accent)' : 'var(--muted)',
            transition: 'all 0.2s'
          })}>
            {icon}{label}
          </NavLink>
        ))}
        <div style={{ marginTop: 'auto' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginBottom: '0.8rem' }}>{user?.name}</div>
          <button className="btn btn-ghost" style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.5rem' }} onClick={handleLogout}>
            <LogOut size={14} /> Logout
          </button>
        </div>
      </aside>
      <main style={{ flex: 1, padding: '2rem', overflow: 'auto' }}>
        <Outlet />
      </main>
    </div>
  );
}