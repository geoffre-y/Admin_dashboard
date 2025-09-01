import React, { useState, useEffect } from 'react';
import { Eye, Lock, Unlock, XCircle, AlertCircle, DollarSign, CreditCard } from 'lucide-react';

// Types - Updated with Wallets
interface User {
  id: number;
  email: string;
  firstName: string;
  surname: string;
  phoneNumber: string;
}

interface Wallet {
  balance: string;
  currency: string;
}

interface Account {
  id: number;
  userId: number;
  accountNumber: string;
  accountType: 'checking' | 'savings' | 'business';
  currency: string;
  status: 'active' | 'frozen' | 'closed';
  createdAt: string;
  updatedAt: string;
  User: User;
  Wallets?: Wallet[];
}

interface AccountsResponse {
  success: boolean;
  data: {
    accounts: Account[];
    totalAccounts: number;
    currentPage: number;
    totalPages: number;
  };
  message?: string;
}

const AccountsManagement: React.FC = () => {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const API_BASE_URL = 'http://localhost:3000/api/admin';

  // Helper function to get admin data
  const getAdminData = (): any | null => {
    try {
      const adminData = sessionStorage.getItem('adminData');
      if (!adminData) return null;
      
      const parsedData = JSON.parse(adminData);
      if (!parsedData.token || !parsedData.id || !parsedData.role) {
        return null;
      }
      
      return parsedData;
    } catch (error) {
      console.error('Error parsing adminData:', error);
      return null;
    }
  };

  const formatBalance = (account: Account) => {
  // Find the wallet that matches the account's currency
  const matchingWallet = account.Wallets?.find(wallet => wallet.currency === account.currency);
  
  const balance = matchingWallet ? matchingWallet.balance : '0';
  const currency = matchingWallet ? matchingWallet.currency : account.currency;
    
  const amount = parseFloat(balance || '0');
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
  }).format(amount);
};

  // Fetch accounts
  const fetchAccounts = async (page: number = 1) => {
    try {
      setLoading(true);
      const adminData = getAdminData();
      
      if (!adminData) {
        setError('Please login to access accounts');
        setLoading(false);
        return;
      }

      const params = new URLSearchParams({
        page: page.toString(),
        limit: '10',
        ...(statusFilter !== 'all' && { status: statusFilter }),
        ...(typeFilter !== 'all' && { accountType: typeFilter }),
        ...(searchTerm && { search: searchTerm })
      });

      const response = await fetch(`${API_BASE_URL}/accounts?${params}`, {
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
          setError('Session expired. Please login again.');
          setLoading(false);
          return;
        }
        throw new Error('Failed to fetch accounts');
      }

      const data: AccountsResponse = await response.json();
      if (data.success) {
        setAccounts(data.data.accounts);
        setCurrentPage(data.data.currentPage);
        setTotalPages(data.data.totalPages);
        setError(null);
      } else {
        throw new Error(data.message || 'Failed to fetch accounts');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred';
      setError(errorMessage);
      console.error('Error fetching accounts:', err);
    } finally {
      setLoading(false);
    }
  };

  // Update account status
  const updateAccountStatus = async (id: number, status: string) => {
    try {
      setUpdating(true);
      const adminData = getAdminData();
      
      if (!adminData) {
        setError('Please login to update account status');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/accounts/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminData.token}`,
        },
        credentials: 'include',
        body: JSON.stringify({ status })
      });

      if (!response.ok) {
        throw new Error('Failed to update account status');
      }

      const data = await response.json();
      if (data.success) {
        // Refresh the list
        fetchAccounts(currentPage);
        setShowModal(false);
        setSelectedAccount(null);
        setError(null);
      } else {
        throw new Error(data.message || 'Failed to update account status');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred';
      setError(errorMessage);
      console.error('Error updating account status:', err);
    } finally {
      setUpdating(false);
    }
  };

  // Load accounts on component mount and when filters change
  useEffect(() => {
    fetchAccounts(currentPage);
  }, [currentPage, statusFilter, typeFilter]);

  // Handle search
  useEffect(() => {
    const delayedSearch = setTimeout(() => {
      setCurrentPage(1);
      fetchAccounts(1);
    }, 500);

    return () => clearTimeout(delayedSearch);
  }, [searchTerm]);

  // Handle view account
  const handleViewAccount = (account: Account) => {
    setSelectedAccount(account);
    setShowModal(true);
  };

  // Get status badge color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return '#10b981';
      case 'frozen': return '#f59e0b';
      case 'closed': return '#ef4444';
      default: return '#6b7280';
    }
  };

  // Get account type badge color
  const getTypeColor = (type: string) => {
    switch (type) {
      case 'checking': return '#3b82f6';
      case 'savings': return '#10b981';
      case 'business': return '#8b5cf6';
      default: return '#6b7280';
    }
  };

  const styles = {
    container: {
      display: 'flex',
      flexDirection: 'column' as const,
      gap: '1.5rem'
    },
    header: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: '1rem'
    },
    title: {
      fontSize: '1.25rem',
      fontWeight: '600',
      color: '#1f2937'
    },
    filtersContainer: {
      display: 'flex',
      gap: '1rem',
      alignItems: 'center',
      flexWrap: 'wrap' as const
    },
    filterGroup: {
      display: 'flex',
      flexDirection: 'column' as const,
      gap: '0.25rem'
    },
    filterLabel: {
      fontSize: '0.75rem',
      color: '#6b7280',
      fontWeight: '500'
    },
    select: {
      padding: '0.5rem',
      border: '1px solid #d1d5db',
      borderRadius: '0.375rem',
      fontSize: '0.875rem',
      minWidth: '120px'
    },
    searchInput: {
      padding: '0.5rem',
      border: '1px solid #d1d5db',
      borderRadius: '0.375rem',
      fontSize: '0.875rem',
      minWidth: '200px'
    },
    card: {
      backgroundColor: 'white',
      borderRadius: '0.5rem',
      boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
      overflow: 'hidden'
    },
    table: {
      width: '100%',
      borderCollapse: 'collapse' as const
    },
    th: {
      backgroundColor: '#f9fafb',
      padding: '0.75rem',
      textAlign: 'left' as const,
      fontSize: '0.875rem',
      fontWeight: '500',
      color: '#374151',
      borderBottom: '1px solid #e5e7eb'
    },
    td: {
      padding: '0.75rem',
      fontSize: '0.875rem',
      color: '#6b7280',
      borderBottom: '1px solid #e5e7eb'
    },
    badge: (color: string) => ({
      display: 'inline-flex',
      alignItems: 'center',
      padding: '0.25rem 0.75rem',
      borderRadius: '9999px',
      fontSize: '0.75rem',
      fontWeight: '500',
      backgroundColor: `${color}20`,
      color: color,
      textTransform: 'capitalize' as const
    }),
    button: {
      padding: '0.5rem 1rem',
      borderRadius: '0.375rem',
      fontSize: '0.875rem',
      fontWeight: '500',
      cursor: 'pointer',
      border: 'none',
      transition: 'all 0.2s',
      display: 'flex',
      alignItems: 'center',
      gap: '0.25rem'
    },
    viewButton: {
      backgroundColor: '#3b82f6',
      color: 'white'
    },
    statusButton: (status: string) => ({
      backgroundColor: getStatusColor(status),
      color: 'white'
    }),
    modal: {
      position: 'fixed' as const,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    },
    modalContent: {
      backgroundColor: 'white',
      borderRadius: '0.5rem',
      padding: '1.5rem',
      width: '90%',
      maxWidth: '600px',
      maxHeight: '90vh',
      overflowY: 'auto' as const
    },
    modalHeader: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: '1rem'
    },
    modalTitle: {
      fontSize: '1.25rem',
      fontWeight: '600',
      color: '#1f2937'
    },
    closeButton: {
      backgroundColor: 'transparent',
      border: 'none',
      fontSize: '1.5rem',
      cursor: 'pointer',
      color: '#6b7280'
    },
    detailsGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
      gap: '1rem',
      marginBottom: '1.5rem'
    },
    detailItem: {
      marginBottom: '0.5rem'
    },
    detailLabel: {
      fontSize: '0.875rem',
      fontWeight: '500',
      color: '#374151',
      marginBottom: '0.25rem'
    },
    detailValue: {
      fontSize: '0.875rem',
      color: '#6b7280'
    },
    balanceValue: {
      fontSize: '1.25rem',
      fontWeight: '600',
      color: '#10b981'
    },
    buttonGroup: {
      display: 'flex',
      gap: '0.5rem',
      marginTop: '1rem',
      flexWrap: 'wrap' as const
    },
    pagination: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      gap: '1rem',
      marginTop: '1rem'
    },
    paginationButton: {
      padding: '0.5rem 1rem',
      border: '1px solid #d1d5db',
      backgroundColor: 'white',
      borderRadius: '0.375rem',
      cursor: 'pointer',
      fontSize: '0.875rem'
    },
    paginationInfo: {
      fontSize: '0.875rem',
      color: '#6b7280'
    },
    error: {
      backgroundColor: '#fef2f2',
      color: '#dc2626',
      padding: '0.75rem',
      borderRadius: '0.375rem',
      fontSize: '0.875rem',
      border: '1px solid #fecaca',
      marginBottom: '1rem'
    },
    loading: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '2rem',
      color: '#6b7280'
    },
    emptyState: {
      textAlign: 'center' as const,
      padding: '2rem',
      color: '#6b7280'
    }
  };

  if (loading) {
    return (
      <div style={styles.loading}>
        <div>Loading accounts...</div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>Accounts Management</h2>
        <div style={styles.filtersContainer}>
          <div style={styles.filterGroup}>
            <label style={styles.filterLabel}>Search</label>
            <input
              type="text"
              placeholder="Search by account number..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={styles.searchInput}
            />
          </div>
          <div style={styles.filterGroup}>
            <label style={styles.filterLabel}>Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={styles.select}
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="frozen">Frozen</option>
              <option value="closed">Closed</option>
            </select>
          </div>
          <div style={styles.filterGroup}>
            <label style={styles.filterLabel}>Type</label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              style={styles.select}
            >
              <option value="all">All Types</option>
              <option value="checking">Checking</option>
              <option value="savings">Savings</option>
              <option value="business">Business</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div style={styles.error}>
          <AlertCircle size={16} style={{ marginRight: '0.5rem', display: 'inline' }} />
          {error}
        </div>
      )}

      <div style={styles.card}>
        {accounts.length === 0 ? (
          <div style={styles.emptyState}>
            <p>No accounts found for the selected filters.</p>
          </div>
        ) : (
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Account Number</th>
                <th style={styles.th}>Account Holder</th>
                <th style={styles.th}>Type</th>
                <th style={styles.th}>Balance</th>
                <th style={styles.th}>Status</th>
                <th style={styles.th}>Created</th>
                <th style={styles.th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((account) => (
                <tr key={account.id}>
                  <td style={styles.td}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <CreditCard size={16} />
                      {account.accountNumber}
                    </div>
                  </td>
                  <td style={styles.td}>
                    <div>
                      <div style={{ fontWeight: '500', color: '#1f2937' }}>
                        {account.User.firstName} {account.User.surname}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                        {account.User.email}
                      </div>
                    </div>
                  </td>
                  <td style={styles.td}>
                    <span style={styles.badge(getTypeColor(account.accountType))}>
                      {account.accountType}
                    </span>
                  </td>
                  <td style={styles.td}>
                    <span style={{ fontWeight: '500', color: '#10b981' }}>
                      {formatBalance(account)}
                    </span>
                  </td>
                  <td style={styles.td}>
                    <span style={styles.badge(getStatusColor(account.status))}>
                      {account.status}
                    </span>
                  </td>
                  <td style={styles.td}>
                    {new Date(account.createdAt).toLocaleDateString()}
                  </td>
                  <td style={styles.td}>
                    <button
                      onClick={() => handleViewAccount(account)}
                      style={{ ...styles.button, ...styles.viewButton }}
                    >
                      <Eye size={16} />
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {totalPages > 1 && (
          <div style={styles.pagination}>
            <button
              onClick={() => setCurrentPage(currentPage - 1)}
              disabled={currentPage === 1}
              style={styles.paginationButton}
            >
              Previous
            </button>
            <div style={styles.paginationInfo}>
              Page {currentPage} of {totalPages}
            </div>
            <button
              onClick={() => setCurrentPage(currentPage + 1)}
              disabled={currentPage === totalPages}
              style={styles.paginationButton}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Modal for viewing account details */}
      {showModal && selectedAccount && (
        <div style={styles.modal}>
          <div style={styles.modalContent}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>Account Details</h3>
              <button
                onClick={() => setShowModal(false)}
                style={styles.closeButton}
              >
                ×
              </button>
            </div>

            <div style={styles.detailsGrid}>
              <div style={styles.detailItem}>
                <div style={styles.detailLabel}>Account Number</div>
                <div style={styles.detailValue}>{selectedAccount.accountNumber}</div>
              </div>
              <div style={styles.detailItem}>
                <div style={styles.detailLabel}>Account Holder</div>
                <div style={styles.detailValue}>
                  {selectedAccount.User.firstName} {selectedAccount.User.surname}
                </div>
              </div>
              <div style={styles.detailItem}>
                <div style={styles.detailLabel}>Email</div>
                <div style={styles.detailValue}>{selectedAccount.User.email}</div>
              </div>
              <div style={styles.detailItem}>
                <div style={styles.detailLabel}>Phone</div>
                <div style={styles.detailValue}>{selectedAccount.User.phoneNumber}</div>
              </div>
              <div style={styles.detailItem}>
                <div style={styles.detailLabel}>Account Type</div>
                <div style={styles.detailValue}>
                  <span style={styles.badge(getTypeColor(selectedAccount.accountType))}>
                    {selectedAccount.accountType}
                  </span>
                </div>
              </div>
              <div style={styles.detailItem}>
                <div style={styles.detailLabel}>Balance</div>
                <div style={styles.balanceValue}>
                  {formatBalance(selectedAccount)}
                </div>
              </div>
              <div style={styles.detailItem}>
                <div style={styles.detailLabel}>Status</div>
                <div style={styles.detailValue}>
                  <span style={styles.badge(getStatusColor(selectedAccount.status))}>
                    {selectedAccount.status}
                  </span>
                </div>
              </div>
              <div style={styles.detailItem}>
                <div style={styles.detailLabel}>Created</div>
                <div style={styles.detailValue}>
                  {new Date(selectedAccount.createdAt).toLocaleString()}
                </div>
              </div>
              <div style={styles.detailItem}>
                <div style={styles.detailLabel}>Last Updated</div>
                <div style={styles.detailValue}>
                  {new Date(selectedAccount.updatedAt).toLocaleString()}
                </div>
              </div>
            </div>

            <div style={styles.buttonGroup}>
              {selectedAccount.status === 'active' && (
                <button
                  onClick={() => updateAccountStatus(selectedAccount.id, 'frozen')}
                  disabled={updating}
                  style={{ ...styles.button, ...styles.statusButton('frozen') }}
                >
                  <Lock size={16} />
                  {updating ? 'Updating...' : 'Freeze Account'}
                </button>
              )}
              {selectedAccount.status === 'frozen' && (
                <button
                  onClick={() => updateAccountStatus(selectedAccount.id, 'active')}
                  disabled={updating}
                  style={{ ...styles.button, ...styles.statusButton('active') }}
                >
                  <Unlock size={16} />
                  {updating ? 'Updating...' : 'Activate Account'}
                </button>
              )}
              {selectedAccount.status !== 'closed' && (
                <button
                  onClick={() => updateAccountStatus(selectedAccount.id, 'closed')}
                  disabled={updating}
                  style={{ ...styles.button, ...styles.statusButton('closed') }}
                >
                  <XCircle size={16} />
                  {updating ? 'Updating...' : 'Close Account'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AccountsManagement;