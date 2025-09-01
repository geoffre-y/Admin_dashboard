import React from 'react';
import {Users,Home,Settings,FileText,DollarSign,Shield,Activity,LogOut,type LucideIcon 
} from 'lucide-react';

interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
}

interface AdminLayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  adminData?: any;   
  onLogout?: () => void;
}

const AdminLayout: React.FC<AdminLayoutProps> = ({ 
  children, 
  activeTab, 
  setActiveTab, 
  adminData, 
  onLogout 
}) => {
  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'accounts', label: 'Accounts', icon: DollarSign },
    { id: 'kyc', label: 'KYC Verification', icon: Shield },
    { id: 'transactions', label: 'Transactions', icon: FileText },
    { id: 'system-health', label: 'System Health', icon: Activity },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const styles = {
    container: {
      display: 'flex',
      height: '100vh',
      backgroundColor: '#f3f4f6',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    },
    sidebar: {
      width: '256px',
      backgroundColor: '#1f2937',
      color: 'white',
      display: 'flex',
      flexDirection: 'column' as const
    },
    sidebarHeader: {
      padding: '1rem',
      borderBottom: '1px solid #374151'
    },
    sidebarTitle: {
      fontSize: '1.25rem',
      fontWeight: 'bold',
      margin: 0
    },
    sidebarSubtitle: {
      color: '#9ca3af',
      fontSize: '0.875rem',
      margin: 0
    },
    nav: {
      flex: 1,
      padding: '1rem',
      overflowY: 'auto' as const
    },
    navList: {
      listStyle: 'none',
      padding: 0,
      margin: 0
    },
    navItem: {
      marginBottom: '0.5rem'
    },
    navButton: (isActive: boolean) => ({
      width: '100%',
      display: 'flex',
      alignItems: 'center',
      padding: '0.75rem 1rem',
      borderRadius: '0.5rem',
      border: 'none',
      textAlign: 'left' as const,
      cursor: 'pointer',
      transition: 'all 0.2s',
      backgroundColor: isActive ? '#2563eb' : 'transparent',
      color: isActive ? 'white' : '#d1d5db',
      fontSize: '0.875rem',
      fontWeight: isActive ? '500' : '400'
    }),
    navIcon: {
      marginRight: '0.75rem',
      flexShrink: 0
    },
    sidebarFooter: {
      padding: '1rem',
      borderTop: '1px solid #374151'
    },
    userInfo: {
      display: 'flex',
      alignItems: 'center',
      marginBottom: '1rem'
    },
    userAvatar: {
      width: '40px',
      height: '40px',
      backgroundColor: '#2563eb',
      borderRadius: '50%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0
    },
    userDetails: {
      marginLeft: '0.75rem',
      minWidth: 0
    },
    userName: {
      fontSize: '0.875rem',
      fontWeight: '500',
      margin: 0,
      whiteSpace: 'nowrap' as const,
      overflow: 'hidden',
      textOverflow: 'ellipsis'
    },
    userEmail: {
      fontSize: '0.75rem',
      color: '#9ca3af',
      margin: 0,
      whiteSpace: 'nowrap' as const,
      overflow: 'hidden',
      textOverflow: 'ellipsis'
    },
    logoutButton: {
      width: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '0.5rem',
      backgroundColor: '#dc2626',
      color: 'white',
      border: 'none',
      borderRadius: '0.375rem',
      cursor: 'pointer',
      fontSize: '0.875rem',
      fontWeight: '500',
      transition: 'background-color 0.2s'
    },
    mainContent: {
      flex: 1,
      display: 'flex',
      flexDirection: 'column' as const,
      overflow: 'hidden'
    },
    header: {
      backgroundColor: 'white',
      boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
      borderBottom: '1px solid #e5e7eb',
      padding: '1rem 1.5rem',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between'
    },
    headerTitle: {
      fontSize: '1.5rem',
      fontWeight: '600',
      color: '#1f2937',
      margin: 0,
      textTransform: 'capitalize' as const
    },
    headerRight: {
      display: 'flex',
      alignItems: 'center',
      gap: '1rem'
    },
    headerDate: {
      fontSize: '0.875rem',
      color: '#6b7280'
    },
    statusIndicator: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
      padding: '0.5rem 0.75rem',
      backgroundColor: '#dcfce7',
      color: '#166534',
      borderRadius: '0.375rem',
      fontSize: '0.75rem',
      fontWeight: '500'
    },
    main: {
      flex: 1,
      overflowY: 'auto' as const,
      backgroundColor: '#f9fafb'
    }
  };

  const getPageTitle = (tab: string) => {
    const item = navItems.find(item => item.id === tab);
    return item ? item.label : 'Dashboard';
  };

  const handleLogout = () => {
    if (onLogout) {
      onLogout();
    }
  };

  return (
    <div style={styles.container}>
      {/* Sidebar */}
      <div style={styles.sidebar}>
        <div style={styles.sidebarHeader}>
          <h1 style={styles.sidebarTitle}>BoniPay Admin</h1>
          <p style={styles.sidebarSubtitle}>Management Console</p>
        </div>
        
        <nav style={styles.nav}>
          <ul style={styles.navList}>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <li key={item.id} style={styles.navItem}>
                  <button
                    onClick={() => setActiveTab(item.id)}
                    style={styles.navButton(isActive)}
                    onMouseEnter={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.backgroundColor = '#374151';
                        e.currentTarget.style.color = 'white';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.backgroundColor = 'transparent';
                        e.currentTarget.style.color = '#d1d5db';
                      }
                    }}
                  >
                    <Icon size={20} style={styles.navIcon} />
                    {item.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
        
        <div style={styles.sidebarFooter}>
          <div style={styles.userInfo}>
            <div style={styles.userAvatar}>
              <span style={{ fontSize: '1rem', fontWeight: '600' }}>
                {adminData?.firstName?.[0]?.toUpperCase() || 'A'}
              </span>
            </div>
            <div style={styles.userDetails}>
              <p style={styles.userName}>
                {adminData?.firstName || 'Admin'} {adminData?.surname || 'User'}
              </p>
              <p style={styles.userEmail}>
                {adminData?.email || 'admin@bonipay.com'}
              </p>
            </div>
          </div>
          
          {onLogout && (
            <button
              onClick={handleLogout}
              style={styles.logoutButton}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#b91c1c';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#dc2626';
              }}
            >
              <LogOut size={16} style={{ marginRight: '0.5rem' }} />
              Sign Out
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div style={styles.mainContent}>
        {/* Header */}
        <header style={styles.header}>
          <h2 style={styles.headerTitle}>
            {getPageTitle(activeTab)}
          </h2>
          
          <div style={styles.headerRight}>
            <div style={styles.statusIndicator}>
              <div style={{
                width: '6px',
                height: '6px',
                backgroundColor: '#22c55e',
                borderRadius: '50%'
              }}></div>
              System Online
            </div>
            
            <div style={styles.headerDate}>
              {new Date().toLocaleDateString('en-US', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </div>
          </div>
        </header>

        {/* Content Area */}
        <main style={styles.main}>
          {children}
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;