import React, { useState, useEffect } from 'react';
import { 
  Search,Filter,RefreshCw,Download,Eye,Calendar,DollarSign,TrendingUp,TrendingDown,ArrowUpDown,CheckCircle,XCircle,Clock,AlertCircle
} from 'lucide-react';

interface Transaction {
  id: number; 
  userid: number; 
  type: 'deposit' | 'withdrawal' | 'transfer';
  amount: number;
  currency: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  fees: number;
  referencenumber: string;
  createdat: string;
  processedat?: string;
  failurereason?: string;
  User?: {
    id: number;
    email: string;
    firstName: string;
    surname: string;
  };
}

interface TransactionsResponse {
  success: boolean;
  data: {
    transactions: Transaction[];
    pagination: {
      total: number;
      page: number;
      pages: number;
      limit: number;
    };
  };
  message?: string;
}

const TransactionsManagement: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState({
    status: 'all',
    type: 'all',
    currency: 'all',
    user_id: '',
    date_from: '',
    date_to: ''
  });
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalTransactions, setTotalTransactions] = useState<number>(0);
  const [isRetrying, setIsRetrying] = useState<number | null>(null); // Changed from string to number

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

  const fetchTransactions = async (page: number = 1): Promise<void> => {
    try {
      setLoading(true);
      setError(null);

      const adminData = getAdminData();
      if (!adminData) {
        setError('Please login to access admin dashboard');
        setLoading(false);
        return;
      }

      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        ...Object.fromEntries(Object.entries(filters).filter(([_, value]) => value && value !== 'all'))
      });

      const response = await fetch(`${API_BASE_URL}/transactions?${params}`, {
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

      const data: TransactionsResponse = await response.json();

      if (data.success) {
        setTransactions(data.data.transactions || []);
        setTotalTransactions(data.data.pagination.total);
        setCurrentPage(data.data.pagination.page);
        setTotalPages(data.data.pagination.pages);
      } else {
        setError(data.message || 'Failed to fetch transactions');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred';
      setError(errorMessage);
      console.error('Error fetching transactions:', err);
    } finally {
      setLoading(false);
    }
  };

  const retryTransaction = async (transactionId: number): Promise<void> => { // Changed parameter type to number
    try {
      setError(null);
      setIsRetrying(transactionId);
      
      const adminData = getAdminData();
      if (!adminData) {
        setError('Please login to access admin dashboard');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/transactions/${transactionId}/retry`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminData.token}`
        },
        credentials: 'include',
        body: JSON.stringify({ reason: 'Manual retry by admin' })
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          sessionStorage.removeItem('adminData');
          window.location.reload();
          return;
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (data.success) {
        // Update transaction in state
        setTransactions(prevTransactions => 
          prevTransactions.map(tx => 
            tx.id === transactionId 
              ? { ...tx, status: 'pending' as const }
              : tx
          )
        );
        
        setError(null);
      } else {
        setError(data.message || 'Failed to retry transaction');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred';
      setError(errorMessage);
      console.error('Error retrying transaction:', err);
    } finally {
      setIsRetrying(null);
    }
  };

  // Load initial data
  useEffect(() => {
    fetchTransactions();
  }, []);

  // Handle filter changes
  useEffect(() => {
    const delayedFetch = setTimeout(() => {
      setCurrentPage(1);
      fetchTransactions(1);
    }, 500);

    return () => clearTimeout(delayedFetch);
  }, [filters]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    fetchTransactions(page);
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD'
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle size={16} style={{ color: '#059669' }} />;
      case 'failed':
        return <XCircle size={16} style={{ color: '#dc2626' }} />;
      case 'pending':
        return <Clock size={16} style={{ color: '#d97706' }} />;
      case 'processing':
        return <RefreshCw size={16} style={{ color: '#3b82f6' }} />;
      default:
        return <AlertCircle size={16} style={{ color: '#6b7280' }} />;
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'deposit':
        return <TrendingUp size={16} style={{ color: '#059669' }} />;
      case 'withdrawal':
        return <TrendingDown size={16} style={{ color: '#dc2626' }} />;
      case 'transfer':
        return <ArrowUpDown size={16} style={{ color: '#3b82f6' }} />;
      default:
        return <DollarSign size={16} style={{ color: '#6b7280' }} />;
    }
  };

  const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
    const getStatusColor = (status: string) => {
      switch (status) {
        case 'completed':
          return { bg: '#dcfce7', text: '#166534' };
        case 'failed':
          return { bg: '#fee2e2', text: '#dc2626' };
        case 'pending':
          return { bg: '#fef3c7', text: '#d97706' };
        case 'processing':
          return { bg: '#dbeafe', text: '#1d4ed8' };
        case 'cancelled':
          return { bg: '#f3f4f6', text: '#374151' };
        default:
          return { bg: '#f3f4f6', text: '#374151' };
      }
    };

    const colors = getStatusColor(status);
    
    return (
      <span style={{ 
        backgroundColor: colors.bg, 
        color: colors.text,
        padding: '0.25rem 0.625rem',
        borderRadius: '9999px',
        fontSize: '0.75rem',
        fontWeight: '500',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.25rem'
      }}>
        {getStatusIcon(status)}
        {status}
      </span>
    );
  };

  const TransactionModal: React.FC<{ transaction: Transaction; onClose: () => void }> = ({ transaction, onClose }) => {
    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000
      }}>
        <div style={{
          backgroundColor: 'white',
          borderRadius: '0.5rem',
          padding: '1.5rem',
          width: '90%',
          maxWidth: '600px',
          maxHeight: '80vh',
          overflowY: 'auto'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1.125rem', fontWeight: '600', margin: 0 }}>Transaction Details</h3>
            <button
              onClick={onClose}
              style={{
                background: 'none',
                border: 'none',
                fontSize: '1.5rem',
                cursor: 'pointer',
                color: '#6b7280'
              }}
            >
              ×
            </button>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.875rem', fontWeight: '500', color: '#374151' }}>Transaction ID</label>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem', fontFamily: 'monospace' }}>{transaction.id}</p>
              </div>
              <div>
                <label style={{ fontSize: '0.875rem', fontWeight: '500', color: '#374151' }}>Reference Number</label>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem', fontFamily: 'monospace' }}>{transaction.referencenumber}</p>
              </div>
              <div>
                <label style={{ fontSize: '0.875rem', fontWeight: '500', color: '#374151' }}>Type</label>
                <div style={{ marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {getTypeIcon(transaction.type)}
                  <span style={{ fontSize: '0.875rem', textTransform: 'capitalize' }}>{transaction.type}</span>
                </div>
              </div>
              <div>
                <label style={{ fontSize: '0.875rem', fontWeight: '500', color: '#374151' }}>Status</label>
                <div style={{ marginTop: '0.25rem' }}>
                  <StatusBadge status={transaction.status} />
                </div>
              </div>
              <div>
                <label style={{ fontSize: '0.875rem', fontWeight: '500', color: '#374151' }}>Amount</label>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '1rem', fontWeight: '600' }}>
                  {formatCurrency(transaction.amount, transaction.currency)}
                </p>
              </div>
              <div>
                <label style={{ fontSize: '0.875rem', fontWeight: '500', color: '#374151' }}>Fees</label>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem' }}>
                  {formatCurrency(transaction.fees || 0, transaction.currency)}
                </p>
              </div>
              <div>
                <label style={{ fontSize: '0.875rem', fontWeight: '500', color: '#374151' }}>Created</label>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem' }}>
                  {formatDate(transaction.createdat)}
                </p>
              </div>
              <div>
                <label style={{ fontSize: '0.875rem', fontWeight: '500', color: '#374151' }}>Processed</label>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem' }}>
                  {transaction.processedat ? formatDate(transaction.processedat) : 'Not processed'}
                </p>
              </div>
            </div>

            {transaction.User && (
              <div style={{ borderTop: '1px solid #e5e7eb', paddingTop: '1rem' }}>
                <label style={{ fontSize: '0.875rem', fontWeight: '500', color: '#374151' }}>User Information</label>
                <div style={{ marginTop: '0.5rem', padding: '0.75rem', backgroundColor: '#f9fafb', borderRadius: '0.375rem' }}>
                  <p style={{ margin: 0, fontSize: '0.875rem', fontWeight: '500' }}>
                    {transaction.User.firstName} {transaction.User.surname}
                  </p>
                  <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem', color: '#6b7280' }}>
                    {transaction.User.email}
                  </p>
                  <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.75rem', color: '#6b7280' }}>
                    User ID: {transaction.User.id}
                  </p>
                </div>
              </div>
            )}

            {transaction.failurereason && (
              <div style={{ borderTop: '1px solid #e5e7eb', paddingTop: '1rem' }}>
                <label style={{ fontSize: '0.875rem', fontWeight: '500', color: '#dc2626' }}>Failure Reason</label>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem', color: '#dc2626', backgroundColor: '#fef2f2', padding: '0.5rem', borderRadius: '0.375rem' }}>
                  {transaction.failurereason}
                </p>
              </div>
            )}

            {transaction.status === 'failed' && (
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                <button
                  onClick={() => {
                    retryTransaction(transaction.id);
                    onClose();
                  }}
                  disabled={isRetrying === transaction.id}
                  style={{
                    backgroundColor: '#3b82f6',
                    color: 'white',
                    border: 'none',
                    borderRadius: '0.375rem',
                    padding: '0.5rem 1rem',
                    fontSize: '0.875rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <RefreshCw size={16} />
                  Retry Transaction
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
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
        <h2 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#1f2937', marginBottom: '0.5rem' }}>
          Transaction Management
        </h2>
        <p style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '1rem' }}>
          Monitor and manage all transactions across the platform
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.875rem', color: '#6b7280' }}>
          <span>Showing {transactions.length} of {totalTransactions} transactions</span>
          {filters.status !== 'all' && (
            <span>• Status: {filters.status}</span>
          )}
          {filters.type !== 'all' && (
            <span>• Type: {filters.type}</span>
          )}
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
            onClick={() => fetchTransactions()}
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

      {/* Filters */}
      <div style={{
        backgroundColor: 'white',
        borderRadius: '0.5rem',
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
        padding: '1.5rem',
        marginBottom: '1.5rem'
      }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
          <div>
            <label style={{ fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem', display: 'block' }}>
              Status
            </label>
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              style={{
                width: '100%',
                padding: '0.5rem 0.75rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                outline: 'none'
              }}
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="processing">Processing</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div>
            <label style={{ fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem', display: 'block' }}>
              Type
            </label>
            <select
              value={filters.type}
              onChange={(e) => handleFilterChange('type', e.target.value)}
              style={{
                width: '100%',
                padding: '0.5rem 0.75rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                outline: 'none'
              }}
            >
              <option value="all">All Types</option>
              <option value="deposit">Deposit</option>
              <option value="withdrawal">Withdrawal</option>
              <option value="transfer">Transfer</option>
            </select>
          </div>

          <div>
            <label style={{ fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem', display: 'block' }}>
              Currency
            </label>
            <select
              value={filters.currency}
              onChange={(e) => handleFilterChange('currency', e.target.value)}
              style={{
                width: '100%',
                padding: '0.5rem 0.75rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                outline: 'none'
              }}
            >
              <option value="all">All Currencies</option>
              <option value="USD">USD</option>
              <option value="CDF">CDF</option>
            </select>
          </div>

          <div>
            <label style={{ fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem', display: 'block' }}>
              User ID
            </label>
            <input
              type="text"
              placeholder="Enter user ID"
              value={filters.user_id}
              onChange={(e) => handleFilterChange('user_id', e.target.value)}
              style={{
                width: '100%',
                padding: '0.5rem 0.75rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                outline: 'none'
              }}
            />
          </div>

          <div>
            <label style={{ fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem', display: 'block' }}>
              Date From
            </label>
            <input
              type="date"
              value={filters.date_from}
              onChange={(e) => handleFilterChange('date_from', e.target.value)}
              style={{
                width: '100%',
                padding: '0.5rem 0.75rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                outline: 'none'
              }}
            />
          </div>

          <div>
            <label style={{ fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem', display: 'block' }}>
              Date To
            </label>
            <input
              type="date"
              value={filters.date_to}
              onChange={(e) => handleFilterChange('date_to', e.target.value)}
              style={{
                width: '100%',
                padding: '0.5rem 0.75rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                outline: 'none'
              }}
            />
          </div>
        </div>

        <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={() => fetchTransactions(1)}
            style={{
              backgroundColor: '#3b82f6',
              color: 'white',
              border: 'none',
              borderRadius: '0.375rem',
              padding: '0.5rem 1rem',
              fontSize: '0.875rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            <Search size={16} />
            Apply Filters
          </button>
          <button
            onClick={() => {
              setFilters({
                status: 'all',
                type: 'all',
                currency: 'all',
                user_id: '',
                date_from: '',
                date_to: ''
              });
            }}
            style={{
              backgroundColor: '#6b7280',
              color: 'white',
              border: 'none',
              borderRadius: '0.375rem',
              padding: '0.5rem 1rem',
              fontSize: '0.875rem',
              cursor: 'pointer'
            }}
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* Transactions Table */}
      <div style={{
        backgroundColor: 'white',
        borderRadius: '0.5rem',
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
        overflow: 'hidden'
      }}>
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
                  Transaction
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
                  User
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
                  Type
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
                  Amount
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
                <th style={{ 
                  padding: '0.75rem 1.5rem', 
                  textAlign: 'left', 
                  fontSize: '0.75rem', 
                  fontWeight: '500', 
                  color: '#6b7280', 
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em'
                }}>
                  Date
                </th>
                <th style={{ 
                  padding: '0.75rem 1.5rem', 
                  textAlign: 'right', 
                  fontSize: '0.75rem', 
                  fontWeight: '500', 
                  color: '#6b7280', 
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em'
                }}>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody style={{ backgroundColor: 'white' }}>
              {transactions.map((transaction) => (
                <tr key={transaction.id} style={{ borderTop: '1px solid #e5e7eb' }}>
                  
                  <td style={{ padding: '1rem 1.5rem' }}>
                    <div>
                      <div style={{ fontSize: '0.875rem', fontWeight: '500', color: '#1f2937', fontFamily: 'monospace' }}>
                        {transaction.referencenumber}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                        ID: {String(transaction.id).slice(0, 8)}...
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '1rem 1.5rem' }}>
                    {transaction.User ? (
                      <div>
                        <div style={{ fontSize: '0.875rem', fontWeight: '500', color: '#1f2937' }}>
                          {transaction.User.firstName} {transaction.User.surname}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                          {transaction.User.email}
                        </div>
                      </div>
                    ) : (
                      <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                        User ID: {transaction.userid}
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '1rem 1.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      {getTypeIcon(transaction.type)}
                      <span style={{ fontSize: '0.875rem', textTransform: 'capitalize' }}>{transaction.type}</span>
                    </div>
                  </td>
                  <td style={{ padding: '1rem 1.5rem' }}>
                    <div>
                      <div style={{ fontSize: '0.875rem', fontWeight: '600', color: '#1f2937' }}>
                        {formatCurrency(transaction.amount, transaction.currency)}
                      </div>
                      {transaction.fees > 0 && (
                        <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                          Fee: {formatCurrency(transaction.fees, transaction.currency)}
                        </div>
                      )}
                    </div>
                  </td>
                  <td style={{ padding: '1rem 1.5rem' }}>
                    <StatusBadge status={transaction.status} />
                  </td>
                  <td style={{ padding: '1rem 1.5rem', fontSize: '0.875rem', color: '#6b7280' }}>
                    {formatDate(transaction.createdat)}
                  </td>
                  <td style={{ padding: '1rem 1.5rem', textAlign: 'right' }}>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                      <button
                        onClick={() => setSelectedTransaction(transaction)}
                        style={{
                          backgroundColor: 'transparent',
                          border: 'none',
                          color: '#3b82f6',
                          cursor: 'pointer',
                          padding: '0.25rem'
                        }}
                      >
                        <Eye size={16} />
                      </button>
                      {transaction.status === 'failed' && (
                        <button
                          onClick={() => retryTransaction(transaction.id)}
                          disabled={isRetrying === transaction.id}
                          style={{
                            backgroundColor: 'transparent',
                            border: 'none',
                            color: '#059669',
                            cursor: isRetrying === transaction.id ? 'not-allowed' : 'pointer',
                            padding: '0.25rem',
                            opacity: isRetrying === transaction.id ? 0.5 : 1
                          }}
                        >
                          <RefreshCw size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {transactions.length === 0 && !loading && (
          <div style={{ textAlign: 'center', padding: '3rem' }}>
            <DollarSign size={48} style={{ color: '#9ca3af', margin: '0 auto 1rem' }} />
            <p style={{ color: '#6b7280' }}>No transactions found matching your criteria.</p>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{
            backgroundColor: 'white',
            padding: '0.75rem 1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid #e5e7eb'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                style={{
                  padding: '0.5rem 1rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.375rem',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  backgroundColor: 'white',
                  color: '#374151',
                  cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                  opacity: currentPage === 1 ? 0.5 : 1
                }}
              >
                Previous
              </button>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <span style={{ fontSize: '0.875rem', color: '#374151' }}>
                  Page {currentPage} of {totalPages}
                </span>
              </div>

              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                style={{
                  padding: '0.5rem 1rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.375rem',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  backgroundColor: 'white',
                  color: '#374151',
                  cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                  opacity: currentPage === totalPages ? 0.5 : 1
                }}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Transaction Details Modal */}
      {selectedTransaction && (
        <TransactionModal 
          transaction={selectedTransaction} 
          onClose={() => setSelectedTransaction(null)} 
        />
      )}
    </div>
  );
};

export default TransactionsManagement;