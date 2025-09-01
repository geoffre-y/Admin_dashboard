import React, { useState, useEffect } from 'react';
import { Search, XCircle, Eye, User } from 'lucide-react';

interface User {
  id: string;
  email: string;
  firstName: string;
  surname: string;
  phoneNumber: string;
  lastLoginAt?: string;
  emailVerified?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface UsersResponse {
  success: boolean;
  data: {
    users: User[];
    totalUsers: number;
    currentPage: number;
    totalPages: number;
  };
  message?: string; 
}

const UsersManagement: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalUsers, setTotalUsers] = useState<number>(0);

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

  const fetchUsers = async (page: number = 1, search: string = ''): Promise<void> => {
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
        limit: '10',
        ...(search && { search })
      });

      const response = await fetch(`${API_BASE_URL}/users?${params}`, {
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

      const data: UsersResponse = await response.json();

      if (data.success) {
        setUsers(data.data.users || []);
        setTotalUsers(data.data.totalUsers);
        setCurrentPage(data.data.currentPage);
        setTotalPages(data.data.totalPages);
      } else {
        setError(data.message || 'Failed to fetch users');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred';
      setError(errorMessage);
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserDetails = async (userId: string): Promise<void> => {
    try {
      const adminData = getAdminData();
      if (!adminData) return;

      const response = await fetch(`${API_BASE_URL}/users/${userId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminData.token}`
        },
        credentials: 'include'
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setSelectedUser(data.data.user);
        }
      }
    } catch (err) {
      console.error('Error fetching user details:', err);
    }
  };

  // Load initial data
  useEffect(() => {
    fetchUsers();
  }, []);

  // Handle search changes
  useEffect(() => {
    const delayedSearch = setTimeout(() => {
      setCurrentPage(1);
      fetchUsers(1, searchTerm);
    }, 500);

    return () => clearTimeout(delayedSearch);
  }, [searchTerm]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    fetchUsers(page, searchTerm);
  };

  const handleViewUser = (user: User) => {
    setSelectedUser(user);
    fetchUserDetails(user.id);
  };

  const UserModal: React.FC<{ user: User; onClose: () => void }> = ({ user, onClose }) => {
    const formatDate = (dateString: string | undefined) => {
      if (!dateString) return 'N/A';
      return new Date(dateString).toLocaleString();
    };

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
          maxWidth: '500px',
          maxHeight: '80vh',
          overflowY: 'auto'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1.125rem', fontWeight: '600', margin: 0 }}>User Details</h3>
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
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{
                width: '60px',
                height: '60px',
                backgroundColor: '#3b82f6',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontSize: '1.5rem',
                fontWeight: 'bold'
              }}>
                {user.firstName?.[0]?.toUpperCase() || '?'}
              </div>
              <div>
                <h4 style={{ margin: 0, fontSize: '1.125rem', fontWeight: '600' }}>
                  {user.firstName} {user.surname}
                </h4>
                <p style={{ margin: 0, color: '#6b7280', fontSize: '0.875rem' }}>ID: {user.id}</p>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.875rem', fontWeight: '500', color: '#374151' }}>Email</label>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem' }}>{user.email}</p>
              </div>
              <div>
                <label style={{ fontSize: '0.875rem', fontWeight: '500', color: '#374151' }}>Phone</label>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem' }}>{user.phoneNumber}</p>
              </div>
              <div>
                <label style={{ fontSize: '0.875rem', fontWeight: '500', color: '#374151' }}>Email Verified</label>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem' }}>
                  <span style={{
                    backgroundColor: user.emailVerified ? '#dcfce7' : '#fee2e2',
                    color: user.emailVerified ? '#166534' : '#dc2626',
                    padding: '0.25rem 0.5rem',
                    borderRadius: '0.375rem',
                    fontSize: '0.75rem',
                    fontWeight: '500'
                  }}>
                    {user.emailVerified ? 'Verified' : 'Not Verified'}
                  </span>
                </p>
              </div>
              <div>
                <label style={{ fontSize: '0.875rem', fontWeight: '500', color: '#374151' }}>Last Login</label>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem' }}>
                  {formatDate(user.lastLoginAt)}
                </p>
              </div>
              <div>
                <label style={{ fontSize: '0.875rem', fontWeight: '500', color: '#374151' }}>Created</label>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem' }}>
                  {formatDate(user.createdAt)}
                </p>
              </div>
              <div>
                <label style={{ fontSize: '0.875rem', fontWeight: '500', color: '#374151' }}>Updated</label>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem' }}>
                  {formatDate(user.updatedAt)}
                </p>
              </div>
            </div>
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
          User Management
        </h2>
        <p style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '1rem' }}>
          Manage user accounts and view user information
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.875rem', color: '#6b7280' }}>
          <span>Showing {users.length} of {totalUsers} users</span>
          {searchTerm && (
            <span>• Search: "{searchTerm}"</span>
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
            onClick={() => fetchUsers()}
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

      {/* Search */}
      <div style={{
        backgroundColor: 'white',
        borderRadius: '0.5rem',
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
        padding: '1.5rem',
        marginBottom: '1.5rem'
      }}>
        <div style={{ position: 'relative', maxWidth: '400px' }}>
          <Search size={16} style={{ 
            position: 'absolute', 
            left: '0.75rem', 
            top: '50%', 
            transform: 'translateY(-50%)', 
            color: '#9ca3af' 
          }} />
          <input
            type="text"
            placeholder="Search users by email, name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              paddingLeft: '2.5rem',
              paddingRight: '1rem',
              paddingTop: '0.5rem',
              paddingBottom: '0.5rem',
              border: '1px solid #d1d5db',
              borderRadius: '0.5rem',
              fontSize: '0.875rem',
              outline: 'none'
            }}
          />
        </div>
      </div>

      {/* Users Table */}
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
                  Contact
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
                  Email Status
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
                  Last Login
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
              {users.map((user) => (
                <tr key={user.id} style={{ borderTop: '1px solid #e5e7eb' }}>
                  <td style={{ padding: '1rem 1.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <div style={{
                        width: '40px',
                        height: '40px',
                        backgroundColor: '#3b82f6',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: '1rem'
                      }}>
                        <span style={{ color: 'white', fontSize: '0.875rem', fontWeight: '500' }}>
                          {user.firstName?.[0]?.toUpperCase() || '?'}
                        </span>
                      </div>
                      <div>
                        <div style={{ fontSize: '0.875rem', fontWeight: '500', color: '#1f2937' }}>
                          {user.firstName} {user.surname}
                        </div>
                        <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                          ID: {user.id}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '1rem 1.5rem' }}>
                    <div style={{ fontSize: '0.875rem', color: '#1f2937' }}>{user.email}</div>
                    <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>{user.phoneNumber}</div>
                  </td>
                  <td style={{ padding: '1rem 1.5rem' }}>
                    <span style={{
                      backgroundColor: user.emailVerified ? '#dcfce7' : '#fee2e2',
                      color: user.emailVerified ? '#166534' : '#dc2626',
                      padding: '0.25rem 0.625rem',
                      borderRadius: '9999px',
                      fontSize: '0.75rem',
                      fontWeight: '500',
                      display: 'inline-flex',
                      alignItems: 'center'
                    }}>
                      {user.emailVerified ? 'Verified' : 'Not Verified'}
                    </span>
                  </td>
                  <td style={{ padding: '1rem 1.5rem', fontSize: '0.875rem', color: '#6b7280' }}>
                    {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString() : 'Never'}
                  </td>
                  <td style={{ padding: '1rem 1.5rem', textAlign: 'right' }}>
                    <button
                      onClick={() => handleViewUser(user)}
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
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {users.length === 0 && !loading && (
          <div style={{ textAlign: 'center', padding: '3rem' }}>
            <User size={48} style={{ color: '#9ca3af', margin: '0 auto 1rem' }} />
            <p style={{ color: '#6b7280' }}>No users found matching your criteria.</p>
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

      {/* User Details Modal */}
      {selectedUser && (
        <UserModal 
          user={selectedUser} 
          onClose={() => setSelectedUser(null)} 
        />
      )}
    </div>
  );
};

export default UsersManagement;