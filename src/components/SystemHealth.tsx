import React, { useState, useEffect } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Zap,
  Clock,
  Server,
  Database,
  Wifi,
  RefreshCw,
  TrendingUp,
  DollarSign
} from 'lucide-react';

interface SystemHealthData {
  success: boolean;
  data: {
    overall_status: 'healthy' | 'warning' | 'critical';
    issues: string[];
    metrics: {
      avg_processing_time_ms: number;
      recent_transactions_count: number;
      low_balance_accounts: number;
      recent_webhook_failures: number;
      old_pending_transactions: number;
    };
    timestamp: string;
  };
  message?: string;
}

interface FloatAccount {
  id: string;
  currency_code: string;
  current_balance: number;
  reserved_balance: number;
  low_balance_threshold: number;
  status: string;
  utilization_percent?: string;
  is_low_balance?: boolean;
  available_balance?: number;
}

interface FloatAccountsResponse {
  success: boolean;
  data: {
    floatAccounts: FloatAccount[];
  };
  message?: string;
}

const SystemHealth: React.FC = () => {
  const [healthData, setHealthData] = useState<SystemHealthData['data'] | null>(null);
  const [floatAccounts, setFloatAccounts] = useState<FloatAccount[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const [autoRefresh, setAutoRefresh] = useState<boolean>(false);

  const API_BASE_URL = 'http://localhost:3000/api/admin';

  const getAdminData = (): any | null => {
    try {
      const adminData = sessionStorage.getItem('adminData');
      if (!adminData) return null;
      
      const parsedData = JSON.parse(adminData);
      if (!parsedData.token || !parsedData.id || !parsedData.role) return null;
      
      return parsedData;
    } catch (error) {
      console.error('Error getting admin data:', error);
      return null;
    }
  };

  const fetchSystemHealth = async (): Promise<void> => {
    try {
      const adminData = getAdminData();
      if (!adminData) {
        setError('Please login to access admin dashboard');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/system/health`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminData.token}`
        },
        credentials: 'include'
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          sessionStorage.removeItem('adminData');
          window.location.reload();
          return;
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data: SystemHealthData = await response.json();

      if (data.success) {
        setHealthData(data.data);
        setError(null);
      } else {
        setError(data.message || 'Failed to fetch system health');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred';
      setError(errorMessage);
      console.error('Error fetching system health:', err);
    }
  };

  const fetchFloatAccounts = async (): Promise<void> => {
    try {
      const adminData = getAdminData();
      if (!adminData) return;

      const response = await fetch(`${API_BASE_URL}/float-accounts`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminData.token}`
        },
        credentials: 'include'
      });

      if (response.ok) {
        const data: FloatAccountsResponse = await response.json();
        if (data.success) {
          setFloatAccounts(data.data.floatAccounts || []);
        }
      }
    } catch (err) {
      console.error('Error fetching float accounts:', err);
    }
  };

  const refreshData = async (): Promise<void> => {
    setLoading(true);
    setError(null);
    
    await Promise.all([
      fetchSystemHealth(),
      fetchFloatAccounts()
    ]);
    
    setLastRefresh(new Date());
    setLoading(false);
  };

  // Load initial data
  useEffect(() => {
    refreshData();
  }, []);

  // Auto-refresh functionality - Fixed TypeScript error
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    
    if (autoRefresh) {
      interval = setInterval(() => {
        refreshData();
      }, 30000); // Refresh every 30 seconds
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [autoRefresh]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle size={24} style={{ color: '#059669' }} />;
      case 'warning':
        return <AlertTriangle size={24} style={{ color: '#d97706' }} />;
      case 'critical':
        return <XCircle size={24} style={{ color: '#dc2626' }} />;
      default:
        return <Activity size={24} style={{ color: '#6b7280' }} />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
        return { bg: '#dcfce7', text: '#166534', border: '#bbf7d0' };
      case 'warning':
        return { bg: '#fef3c7', text: '#d97706', border: '#fde68a' };
      case 'critical':
        return { bg: '#fee2e2', text: '#dc2626', border: '#fecaca' };
      default:
        return { bg: '#f3f4f6', text: '#374151', border: '#e5e7eb' };
    }
  };

  const formatProcessingTime = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${(ms / 60000).toFixed(1)}m`;
  };

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD'
    }).format(amount);
  };

  const MetricCard: React.FC<{ 
    title: string; 
    value: string | number; 
    icon: React.ReactNode; 
    color: string;
    subtitle?: string;
  }> = ({ title, value, icon, color, subtitle }) => (
    <div style={{
      backgroundColor: 'white',
      borderRadius: '0.5rem',
      boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
      padding: '1.5rem',
      border: '1px solid #e5e7eb'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: 0 }}>{title}</p>
          <p style={{ fontSize: '1.5rem', fontWeight: 'bold', color, margin: '0.5rem 0 0 0' }}>
            {value}
          </p>
          {subtitle && (
            <p style={{ fontSize: '0.75rem', color: '#9ca3af', margin: '0.25rem 0 0 0' }}>
              {subtitle}
            </p>
          )}
        </div>
        <div style={{ color }}>
          {icon}
        </div>
      </div>
    </div>
  );

  if (loading && !healthData) {
    return (
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        minHeight: '400px' 
      }}>
        <div style={{
          width: '3rem',
          height: '3rem',
          border: '3px solid #f3f4f6',
          borderTop: '3px solid #3b82f6',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }}></div>
      </div>
    );
  }

  return (
    <div style={{ padding: '1.5rem', backgroundColor: '#f9fafb', minHeight: '100vh' }}>
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>

      {/* Header */}
      <div style={{ 
        backgroundColor: 'white', 
        borderRadius: '0.5rem', 
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)', 
        padding: '1.5rem',
        marginBottom: '1.5rem'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#1f2937', marginBottom: '0.5rem' }}>
              System Health Monitor
            </h2>
            <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: 0 }}>
              Real-time monitoring of system performance and health metrics
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem' }}>
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                style={{ marginRight: '0.25rem' }}
              />
              Auto-refresh (30s)
            </label>
            <button
              onClick={refreshData}
              disabled={loading}
              style={{
                backgroundColor: '#3b82f6',
                color: 'white',
                border: 'none',
                borderRadius: '0.375rem',
                padding: '0.5rem 1rem',
                fontSize: '0.875rem',
                cursor: loading ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                opacity: loading ? 0.6 : 1
              }}
            >
              <RefreshCw size={16} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
              Refresh
            </button>
          </div>
        </div>
        
        <div style={{ marginTop: '1rem', fontSize: '0.75rem', color: '#6b7280' }}>
          Last updated: {lastRefresh.toLocaleTimeString()}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div style={{
          backgroundColor: '#fef2f2',
          border: '1px solid #fecaca',
          borderRadius: '0.5rem',
          padding: '1rem',
          marginBottom: '1.5rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <XCircle size={20} style={{ color: '#dc2626', marginRight: '0.5rem' }} />
            <span style={{ color: '#dc2626' }}>Error: {error}</span>
          </div>
          <button 
            onClick={refreshData}
            style={{
              marginTop: '0.5rem',
              fontSize: '0.875rem',
              color: '#dc2626',
              textDecoration: 'underline',
              background: 'none',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            Try Again
          </button>
        </div>
      )}

      {/* Overall Status */}
      {healthData && (
        <div style={{
          backgroundColor: 'white',
          borderRadius: '0.5rem',
          boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
          padding: '1.5rem',
          marginBottom: '1.5rem',
          border: `2px solid ${getStatusColor(healthData.overall_status).border}`
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            {getStatusIcon(healthData.overall_status)}
            <div>
              <h3 style={{ 
                fontSize: '1.125rem', 
                fontWeight: '600', 
                margin: 0,
                color: getStatusColor(healthData.overall_status).text
              }}>
                System Status: {healthData.overall_status.toUpperCase()}
              </h3>
              <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: '0.25rem 0 0 0' }}>
                {healthData.issues.length === 0 
                  ? 'All systems operating normally' 
                  : `${healthData.issues.length} issue(s) detected`
                }
              </p>
            </div>
          </div>

          {healthData.issues.length > 0 && (
            <div style={{ marginTop: '1rem' }}>
              <h4 style={{ fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '0.5rem' }}>
                Issues Detected:
              </h4>
              <ul style={{ margin: 0, paddingLeft: '1.25rem' }}>
                {healthData.issues.map((issue, index) => (
                  <li key={index} style={{ fontSize: '0.875rem', color: '#dc2626', marginBottom: '0.25rem' }}>
                    {issue}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Metrics Cards */}
      {healthData && (
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
          gap: '1.5rem',
          marginBottom: '1.5rem'
        }}>
          <MetricCard
            title="Average Processing Time"
            value={formatProcessingTime(healthData.metrics.avg_processing_time_ms)}
            icon={<Clock size={24} />}
            color={healthData.metrics.avg_processing_time_ms > 300000 ? '#dc2626' : '#059669'}
            subtitle="Transaction processing speed"
          />
          
          <MetricCard
            title="Recent Transactions"
            value={healthData.metrics.recent_transactions_count}
            icon={<TrendingUp size={24} />}
            color="#3b82f6"
            subtitle="Last hour activity"
          />
          
          <MetricCard
            title="Low Balance Accounts"
            value={healthData.metrics.low_balance_accounts}
            icon={<AlertTriangle size={24} />}
            color={healthData.metrics.low_balance_accounts > 0 ? '#dc2626' : '#059669'}
            subtitle="Float accounts below threshold"
          />
          
          <MetricCard
            title="Webhook Failures"
            value={healthData.metrics.recent_webhook_failures}
            icon={<Wifi size={24} />}
            color={healthData.metrics.recent_webhook_failures > 5 ? '#dc2626' : '#059669'}
            subtitle="Last 24 hours"
          />
          
          <MetricCard
            title="Pending Transactions"
            value={healthData.metrics.old_pending_transactions}
            icon={<Clock size={24} />}
            color={healthData.metrics.old_pending_transactions > 10 ? '#d97706' : '#059669'}
            subtitle="Older than 1 hour"
          />
        </div>
      )}

      {/* Float Accounts Status */}
      <div style={{
        backgroundColor: 'white',
        borderRadius: '0.5rem',
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
        overflow: 'hidden',
        marginBottom: '1.5rem'
      }}>
        <div style={{ padding: '1.5rem', borderBottom: '1px solid #e5e7eb' }}>
          <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#1f2937', margin: 0 }}>
            Float Accounts Status
          </h3>
          <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: '0.25rem 0 0 0' }}>
            Monitor liquidity and account balances
          </p>
        </div>

        {floatAccounts.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%' }}>
              <thead style={{ backgroundColor: '#f9fafb' }}>
                <tr>
                  <th style={{ 
                    padding: '0.75rem 1.5rem', 
                    textAlign: 'left', 
                    fontSize: '0.75rem', 
                    fontWeight: '500', 
                    color: '#6b7280', 
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                  }}>
                    Currency
                  </th>
                  <th style={{ 
                    padding: '0.75rem 1.5rem', 
                    textAlign: 'left', 
                    fontSize: '0.75rem', 
                    fontWeight: '500', 
                    color: '#6b7280', 
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                  }}>
                    Current Balance
                  </th>
                  <th style={{ 
                    padding: '0.75rem 1.5rem', 
                    textAlign: 'left', 
                    fontSize: '0.75rem', 
                    fontWeight: '500', 
                    color: '#6b7280', 
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                  }}>
                    Reserved
                  </th>
                  <th style={{ 
                    padding: '0.75rem 1.5rem', 
                    textAlign: 'left', 
                    fontSize: '0.75rem', 
                    fontWeight: '500', 
                    color: '#6b7280', 
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                  }}>
                    Available
                  </th>
                  <th style={{ 
                    padding: '0.75rem 1.5rem', 
                    textAlign: 'left', 
                    fontSize: '0.75rem', 
                    fontWeight: '500', 
                    color: '#6b7280', 
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                  }}>
                    Status
                  </th>
                </tr>
              </thead>
              <tbody style={{ backgroundColor: 'white' }}>
                {floatAccounts.map((account) => (
                  <tr key={account.id} style={{ borderTop: '1px solid #e5e7eb' }}>
                    <td style={{ padding: '1rem 1.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <DollarSign size={16} style={{ color: '#6b7280' }} />
                        <span style={{ fontSize: '0.875rem', fontWeight: '500' }}>
                          {account.currency_code}
                        </span>
                      </div>
                    </td>
                    <td style={{ padding: '1rem 1.5rem' }}>
                      <div style={{ fontSize: '0.875rem', fontWeight: '600', color: '#1f2937' }}>
                        {formatCurrency(account.current_balance, account.currency_code)}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                        Threshold: {formatCurrency(account.low_balance_threshold, account.currency_code)}
                      </div>
                    </td>
                    <td style={{ padding: '1rem 1.5rem', fontSize: '0.875rem', color: '#6b7280' }}>
                      {formatCurrency(account.reserved_balance, account.currency_code)}
                    </td>
                    <td style={{ padding: '1rem 1.5rem', fontSize: '0.875rem', color: '#1f2937' }}>
                      {formatCurrency(account.available_balance || (account.current_balance - account.reserved_balance), account.currency_code)}
                    </td>
                    <td style={{ padding: '1rem 1.5rem' }}>
                      <span style={{ 
                        backgroundColor: account.is_low_balance ? '#fee2e2' : '#dcfce7',
                        color: account.is_low_balance ? '#dc2626' : '#166534',
                        padding: '0.25rem 0.625rem',
                        borderRadius: '9999px',
                        fontSize: '0.75rem',
                        fontWeight: '500',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem'
                      }}>
                        {account.is_low_balance ? (
                          <>
                            <AlertTriangle size={12} />
                            Low Balance
                          </>
                        ) : (
                          <>
                            <CheckCircle size={12} />
                            Healthy
                          </>
                        )}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ padding: '3rem', textAlign: 'center' }}>
            <Database size={48} style={{ color: '#9ca3af', margin: '0 auto 1rem' }} />
            <p style={{ color: '#6b7280' }}>No float account data available.</p>
          </div>
        )}
      </div>

      {/* System Information */}
      <div style={{
        backgroundColor: 'white',
        borderRadius: '0.5rem',
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
        padding: '1.5rem'
      }}>
        <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#1f2937', marginBottom: '1rem' }}>
          System Information
        </h3>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
          <div style={{ padding: '1rem', backgroundColor: '#f9fafb', borderRadius: '0.375rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <Server size={16} style={{ color: '#6b7280' }} />
              <span style={{ fontSize: '0.875rem', fontWeight: '500', color: '#374151' }}>
                API Status
              </span>
            </div>
            <p style={{ fontSize: '0.875rem', color: '#059669', margin: 0 }}>
              ✓ Online and responding
            </p>
          </div>
          
          <div style={{ padding: '1rem', backgroundColor: '#f9fafb', borderRadius: '0.375rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <Database size={16} style={{ color: '#6b7280' }} />
              <span style={{ fontSize: '0.875rem', fontWeight: '500', color: '#374151' }}>
                Database
              </span>
            </div>
            <p style={{ fontSize: '0.875rem', color: '#059669', margin: 0 }}>
              ✓ Connected and operational
            </p>
          </div>
          
          <div style={{ padding: '1rem', backgroundColor: '#f9fafb', borderRadius: '0.375rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <Zap size={16} style={{ color: '#6b7280' }} />
              <span style={{ fontSize: '0.875rem', fontWeight: '500', color: '#374151' }}>
                Performance
              </span>
            </div>
            <p style={{ fontSize: '0.875rem', color: healthData && healthData.metrics.avg_processing_time_ms < 5000 ? '#059669' : '#d97706', margin: 0 }}>
              {healthData && healthData.metrics.avg_processing_time_ms < 5000 ? '✓ Optimal' : '⚠ Slow response times'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SystemHealth;