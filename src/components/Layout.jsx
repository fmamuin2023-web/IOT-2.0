import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, Activity, Droplets, Power, BarChart3, Settings, LogOut } from 'lucide-react';
import './Layout.css';

const navItems = [
  { path: '/', label: 'Beranda', icon: <LayoutDashboard size={20} /> },
  { path: '/monitoring', label: 'Monitoring', icon: <Activity size={20} /> },
  { path: '/irigasi', label: 'Irigasi', icon: <Droplets size={20} /> },
  { path: '/kontrol', label: 'Kontrol Perangkat', icon: <Power size={20} /> },
  { path: '/statistik', label: 'Statistik', icon: <BarChart3 size={20} /> },
  { path: '/pengaturan', label: 'Pengaturan', icon: <Settings size={20} /> },
];

export default function Layout() {
  return (
    <div className="app-container">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="logo-icon">
            <Droplets size={24} color="var(--color-primary)" />
          </div>
          <h1 className="logo-text">AgriSense IoT</h1>
        </div>
        
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink 
              key={item.path} 
              to={item.path} 
              className={({isActive}) => `nav-link ${isActive ? 'active' : ''}`}
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        
        <div className="sidebar-footer">
          <button className="nav-link logout-btn">
            <LogOut size={20} />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        <header className="topbar">
          <div className="topbar-search">
             {/* Optional search or breadcrumbs */}
          </div>
          <div className="topbar-profile">
            <div className="profile-info">
              <span className="profile-name">Admin Kebun</span>
              <span className="profile-role">Agrikulturist</span>
            </div>
            <div className="profile-avatar">AK</div>
          </div>
        </header>
        
        <div className="page-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
