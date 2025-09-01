import React, { useState, useEffect } from 'react';
import AdminLayout from './components/AdminLayout';
import UsersManagement from './components/UsersManagement';
import KYCVerification from './components/KYCVerification';
import AccountsManagement from './components/AccountsManagement';
import TransactionsManagement from './components/TransactionsManagement';
import SystemHealth from './components/SystemHealth';

// Admin Login Component
const AdminLogin: React.FC<{ onLoginSuccess: (adminData: any) => void }> = ({ onLoginSuccess }) => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    if (error) setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const response = await fetch('http://localhost:3000/api/admin/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (data.success) {
        if (data.user.role !== 'admin') {
          setError('Access denied. Admin privileges required.');
          return;
        }
        
        const adminData = {
          id: data.user.id,
          email: data.user.email,
          firstName: data.user.firstName,
          surname: data.user.surname,
          otherNames: data.user.otherNames,
          role: data.user.role,
          phoneNumber: data.user.phoneNumber,
          token: data.token,
          loginTime: new Date().toISOString()
        };
        
        sessionStorage.setItem('adminData', JSON.stringify(adminData));
        onLoginSuccess(adminData);
      } else {
        setError(data.message || 'Login failed');
      }
    } catch (error) {
      setError('Network error. Please try again.');
      console.error('Login error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const styles = {
    container: {
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#f3f4f6',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    },
    loginCard: {
      backgroundColor: 'white',
      padding: '2rem',
      borderRadius: '0.5rem',
      boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)',
      width: '100%',
      maxWidth: '400px'
    },
    header: {
      textAlign: 'center' as const,
      marginBottom: '2rem'
    },
    title: {
      fontSize: '1.5rem',
      fontWeight: 'bold',
      color: '#1f2937',
      marginBottom: '0.5rem'
    },
    subtitle: {
      color: '#6b7280',
      fontSize: '0.875rem'
    },
    form: {
      display: 'flex',
      flexDirection: 'column' as const,
      gap: '1rem'
    },
    inputGroup: {
      display: 'flex',
      flexDirection: 'column' as const,
      gap: '0.5rem'
    },
    label: {
      fontSize: '0.875rem',
      fontWeight: '500',
      color: '#374151'
    },
    input: {
      padding: '0.75rem',
      border: '1px solid #d1d5db',
      borderRadius: '0.375rem',
      fontSize: '1rem',
      outline: 'none',
      transition: 'border-color 0.2s'
    },
    button: {
      backgroundColor: '#3b82f6',
      color: 'white',
      padding: '0.75rem',
      border: 'none',
      borderRadius: '0.375rem',
      fontSize: '1rem',
      fontWeight: '500',
      cursor: 'pointer',
      transition: 'background-color 0.2s',
      marginTop: '0.5rem'
    },
    buttonDisabled: {
      backgroundColor: '#9ca3af',
      cursor: 'not-allowed'
    },
    error: {
      backgroundColor: '#fef2f2',
      color: '#dc2626',
      padding: '0.75rem',
      borderRadius: '0.375rem',
      fontSize: '0.875rem',
      border: '1px solid #fecaca'
    },
    loading: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '0.5rem'
    },
    spinner: {
      width: '1rem',
      height: '1rem',
      border: '2px solid transparent',
      borderTop: '2px solid currentColor',
      borderRadius: '50%',
      animation: 'spin 1s linear infinite'
    }
  };

  return (
    <div style={styles.container}>
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
      
      <div style={styles.loginCard}>
        <div style={styles.header}>
          <h1 style={styles.title}>BoniPay Admin</h1>
          <p style={styles.subtitle}>Sign in to your admin dashboard</p>
        </div>

        <div style={styles.form}>
          {error && (
            <div style={styles.error}>
              {error}
            </div>
          )}

          <div style={styles.inputGroup}>
            <label htmlFor="email" style={styles.label}>Email Address</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              style={styles.input}
              placeholder="admin@bonipay.com"
              disabled={isLoading}
            />
          </div>

          <div style={styles.inputGroup}>
            <label htmlFor="password" style={styles.label}>Password</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              style={styles.input}
              placeholder="Enter your password"
              disabled={isLoading}
            />
          </div>

          <button
            type="submit"
            onClick={handleSubmit}
            disabled={isLoading}
            style={{
              ...styles.button,
              ...(isLoading ? styles.buttonDisabled : {})
            }}
          >
            {isLoading ? (
              <div style={styles.loading}>
                <div style={styles.spinner}></div>
                Signing in...
              </div>
            ) : (
              'Sign In'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

// Dashboard Stats Interface
interface DashboardStats {
  success: boolean;
  data: {
    totalUsers: number;
    activeWallets: number;
    transactions: {
      total: number;
      completed: number;
      pending: number;
      failed: number;
      success_rate: string;
    };
    transactionTypes: {
      deposits: number;
      withdrawals: number;
      transfers: number;
    };
    revenue: {
      fee_revenue_30_days: number;
      currency: string;
    };
    walletBalances: Array<{
      currency: string;
      total_balance: string;
      total_available: string;
      total_reserved: string;
    }>;
    floatAccounts: Array<{
      currency_code: string;
      current_balance: number;
      reserved_balance: number;
      low_balance_threshold: number;
      status: string;
    }>;
    webhooks: {
      recent_count: number;
      failed_count: number;
      success_rate: string;
    };
  };
  message?: string;
}

// Main App Component
const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [adminData, setAdminData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats['data'] | null>(null);
  const [statsError, setStatsError] = useState<string | null>(null);

  // API configuration
  const API_BASE_URL = 'http://localhost:3000/api/admin';

  // Helper function to get admin data
  const getAdminData = (): any | null => {
    try {
      const adminData = sessionStorage.getItem('adminData');
      if (!adminData) {
        return null;
      }
      
      const parsedData = JSON.parse(adminData);
      
      if (!parsedData.token || !parsedData.id || !parsedData.role) {
        console.log('Invalid admin data structure');
        return null;
      }
      
      return parsedData;
    } catch (error) {
      console.error('Error parsing adminData:', error);
      return null;
    }
  };

  // Fetch dashboard statistics using the mobile money stats endpoint
  const fetchDashboardStats = async (): Promise<void> => {
    try {
      const adminData = getAdminData();
      if (!adminData) {
        setStatsError('Please login to access admin dashboard');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/mobile-money/stats`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminData.token}`,
        },
        credentials: 'include',
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          sessionStorage.removeItem('adminData');
          setIsLoggedIn(false);
          setStatsError('Session expired. Please login again.');
          return;
        }

        try {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to fetch dashboard stats');
        } catch {
          throw new Error('Failed to fetch dashboard stats');
        }
      }

      const data: DashboardStats = await response.json();
      if (data.success) {
        setDashboardStats(data.data);
        setStatsError(null);
      } else {
        throw new Error(data.message || 'Failed to fetch dashboard stats');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred';
      setStatsError(errorMessage);
      console.error('Error fetching dashboard stats:', err);
    }
  };

  // Check if admin is already logged in on app load
  useEffect(() => {
    const checkAdminAuth = () => {
      const storedAdminData = sessionStorage.getItem('adminData');
      
      if (storedAdminData) {
        try {
          const parsed = JSON.parse(storedAdminData);
          
          if (parsed.role === 'admin' && parsed.token && parsed.id) {
            setAdminData(parsed);
            setIsLoggedIn(true);
          } else {
            console.log('Invalid admin data - missing required fields');
            sessionStorage.removeItem('adminData');
          }
        } catch (error) {
          console.error('Error parsing admin data:', error);
          sessionStorage.removeItem('adminData');
        }
      }
      setIsLoading(false);
    };

    checkAdminAuth();
  }, []);

  // Fetch dashboard stats when logged in
  useEffect(() => {
    if (isLoggedIn) {
      fetchDashboardStats();
    }
  }, [isLoggedIn]);

  const handleLoginSuccess = (userData: any) => {
    setAdminData(userData);
    setIsLoggedIn(true);
  };

  const handleLogout = () => {
    sessionStorage.removeItem('adminData');
    setIsLoggedIn(false);
    setAdminData(null);
    setActiveTab('dashboard');
    setDashboardStats(null);
    setStatsError(null);
  };

  // Show loading spinner while checking auth
  if (isLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f3f4f6'
      }}>
        <div style={{
          width: '2rem',
          height: '2rem',
          border: '3px solid #d1d5db',
          borderTop: '3px solid #3b82f6',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }}></div>
      </div>
    );
  }

  // Show login page if not logged in
  if (!isLoggedIn) {
    return <AdminLogin onLoginSuccess={handleLoginSuccess} />;
  }

  // Dashboard styles
  const styles = {
    card: {
      backgroundColor: 'white',
      borderRadius: '0.5rem',
      boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
      padding: '1.5rem'
    },
    dashboardContainer: {
      display: 'flex',
      flexDirection: 'column' as const,
      gap: '1.5rem'
    },
    statsGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
      gap: '1.5rem'
    },
    statsCard: {
      backgroundColor: 'white',
      borderRadius: '0.5rem',
      boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
      padding: '1.5rem'
    },
    statsTitle: {
      fontSize: '1.125rem',
      fontWeight: '600',
      color: '#1f2937',
      marginBottom: '0.5rem'
    },
    statsNumber: {
      fontSize: '1.875rem',
      fontWeight: 'bold',
      marginBottom: '0.5rem'
    },
    statsSubtext: {
      fontSize: '0.875rem',
      color: '#6b7280'
    },
    welcomeTitle: {
      fontSize: '1.125rem',
      fontWeight: '600',
      color: '#1f2937',
      marginBottom: '1rem'
    },
    welcomeText: {
      color: '#6b7280',
      lineHeight: '1.6'
    },
    errorContainer: {
      backgroundColor: '#fef2f2',
      border: '1px solid #fecaca',
      borderRadius: '0.5rem',
      padding: '1rem',
      marginBottom: '1rem'
    },
    errorText: {
      color: '#dc2626',
      fontSize: '0.875rem'
    },
    retryButton: {
      marginTop: '0.5rem',
      fontSize: '0.875rem',
      color: '#dc2626',
      textDecoration: 'underline',
      border: 'none',
      background: 'none',
      cursor: 'pointer'
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <div style={styles.dashboardContainer}>
            {statsError && (
              <div style={styles.errorContainer}>
                <div style={styles.errorText}>Error loading dashboard stats: {statsError}</div>
                <button 
                  onClick={fetchDashboardStats}
                  style={styles.retryButton}
                >
                  Retry
                </button>
              </div>
            )}
            
            {dashboardStats && (
              <div style={styles.statsGrid}>
                <div style={styles.statsCard}>
                  <h3 style={styles.statsTitle}>Total Users</h3>
                  <p style={{...styles.statsNumber, color: '#3b82f6'}}>
                    {dashboardStats.totalUsers?.toLocaleString() || '0'}
                  </p>
                  <p style={styles.statsSubtext}>All registered users</p>
                </div>
                <div style={styles.statsCard}>
                  <h3 style={styles.statsTitle}>Active Wallets</h3>
                  <p style={{...styles.statsNumber, color: '#10b981'}}>
                    {dashboardStats.activeWallets?.toLocaleString() || '0'}
                  </p>
                  <p style={styles.statsSubtext}>Currently active wallets</p>
                </div>
                <div style={styles.statsCard}>
                  <h3 style={styles.statsTitle}>Total Transactions</h3>
                  <p style={{...styles.statsNumber, color: '#8b5cf6'}}>
                    {dashboardStats.transactions?.total?.toLocaleString() || '0'}
                  </p>
                  <p style={styles.statsSubtext}>Success rate: {dashboardStats.transactions?.success_rate || '0'}%</p>
                </div>
                <div style={styles.statsCard}>
                  <h3 style={styles.statsTitle}>Pending Transactions</h3>
                  <p style={{...styles.statsNumber, color: '#f59e0b'}}>
                    {dashboardStats.transactions?.pending?.toLocaleString() || '0'}
                  </p>
                  <p style={styles.statsSubtext}>Awaiting processing</p>
                </div>
                <div style={styles.statsCard}>
                  <h3 style={styles.statsTitle}>Revenue (30 days)</h3>
                  <p style={{...styles.statsNumber, color: '#059669'}}>
                    ${dashboardStats.revenue?.fee_revenue_30_days?.toFixed(2) || '0.00'}
                  </p>
                  <p style={styles.statsSubtext}>Fee revenue in {dashboardStats.revenue?.currency || 'USD'}</p>
                </div>
                <div style={styles.statsCard}>
                  <h3 style={styles.statsTitle}>Webhook Health</h3>
                  <p style={{...styles.statsNumber, color: '#dc2626'}}>
                    {dashboardStats.webhooks?.success_rate || '100'}%
                  </p>
                  <p style={styles.statsSubtext}>{dashboardStats.webhooks?.failed_count || 0} failures recently</p>
                </div>
              </div>
            )}
            
            <div style={styles.card}>
              <h3 style={styles.welcomeTitle}>Welcome back, {adminData?.firstName}!</h3>
              <p style={styles.welcomeText}>
                This is your admin dashboard where you can manage users, accounts, KYC verification, and more.
                Use the navigation menu to explore different sections.
              </p>
            </div>
          </div>
        );
      case 'users':
        return <UsersManagement />;
      case 'accounts':
        return <AccountsManagement />;
      case 'kyc':
        return <KYCVerification />;
      case 'transactions':
        return <TransactionsManagement />;
      case 'system-health':
        return <SystemHealth />;
      case 'settings':
        return (
          <div style={styles.card}>
            <h3 style={styles.welcomeTitle}>Settings</h3>
            <p style={styles.welcomeText}>Admin settings coming soon...</p>
          </div>
        );
      default:
        return renderContent();
    }
  };

  return (
    <div className="App">
      <AdminLayout 
        activeTab={activeTab} 
        setActiveTab={setActiveTab}
        adminData={adminData}
        onLogout={handleLogout}
      >
        {renderContent()}
      </AdminLayout>
    </div>
  );
};

export default App;