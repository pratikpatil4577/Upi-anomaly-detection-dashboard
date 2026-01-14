import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Activity, BarChart3, Search, Download, Menu, X } from 'lucide-react';

const Sidebar = ({ open, setOpen }) => {
  const location = useLocation();

  const menuItems = [
    { icon: Home, label: 'Dashboard', path: '/' },
    { icon: Activity, label: 'Real-Time Monitor', path: '/monitor' },
    { icon: BarChart3, label: 'Historical Analysis', path: '/historical' },
    { icon: Search, label: 'Root Cause Analysis', path: '/root-cause' },
    { icon: Download, label: 'Export Data', path: '/export' },
  ];

  return (
    <>
      <button
        data-testid="sidebar-toggle-btn"
        onClick={() => setOpen(!open)}
        className="fixed top-4 left-4 z-[110] p-2 bg-card border border-border rounded-lg hover:bg-secondary transition-colors duration-200"
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>

      <aside
        data-testid="sidebar"
        className={`fixed left-0 top-0 h-screen w-64 bg-card/50 backdrop-blur-xl border-r border-border transition-transform duration-300 z-[100] ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full p-6">
          <div className="mb-10 mt-12">
            <h1 className="text-2xl font-heading font-bold tracking-tight text-primary">
              AnomalyWatch
            </h1>
            <p className="text-xs text-muted-foreground mt-1 tracking-widest uppercase">Transaction Monitor</p>
          </div>

          <nav className="flex-1 space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                    isActive
                      ? 'bg-primary text-white shadow-[0_0_15px_rgba(59,130,246,0.5)]'
                      : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                  }`}
                >
                  <Icon size={20} />
                  <span className="font-medium">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="pt-6 border-t border-border">
            <div className="text-xs text-muted-foreground">
              <p>Version 1.0.0</p>
              <p className="mt-1">© 2025 AnomalyWatch</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;