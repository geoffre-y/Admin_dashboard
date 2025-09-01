import React, { useState, useEffect } from 'react';
import { Eye, Check, X, Clock, AlertCircle } from 'lucide-react';

// Types
interface User {
  email: string;
  firstName: string;
  surname: string;
  phoneNumber: string;
}

interface KYCRequest {
  id: number;
  userId: number;
  fullName: string;
  nationality: string;
  gender: string;
  dateOfBirth: string;
  identityType: string;
  identityNumber: string;
  documentPath: string;
  verificationStatus: 'pending' | 'verified' | 'rejected' | 'incomplete';
  rejectionReason?: string;
  verifiedAt?: string;
  createdAt: string;
  updatedAt: string;
  User: User;
}

interface KYCResponse {
  success: boolean;
  data: {
    kycRequests: KYCRequest[];
    totalRequests: number;
    currentPage: number;
    totalPages: number;
  };
  message?: string;
}

const KYCVerification: React.FC = () => {
  const [kycRequests, setKycRequests] = useState<KYCRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedRequest, setSelectedRequest] = useState<KYCRequest | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('pending');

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

  // Fetch KYC requests
  const fetchKycRequests = async (page: number = 1, status: string = 'pending') => {
    try {
      setLoading(true);
      const adminData = getAdminData();
      
      if (!adminData) {
        setError('Please login to access KYC requests');
        setLoading(false);
        return;
      }

      const response = await fetch(`${API_BASE_URL}/kyc/requests?page=${page}&limit=10&verificationStatus=${status}`, {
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
        throw new Error('Failed to fetch KYC requests');
      }

      const data: KYCResponse = await response.json();
      if (data.success) {
        setKycRequests(data.data.kycRequests);
        setCurrentPage(data.data.currentPage);
        setTotalPages(data.data.totalPages);
        setError(null);
      } else {
        throw new Error(data.message || 'Failed to fetch KYC requests');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred';
      setError(errorMessage);
      console.error('Error fetching KYC requests:', err);
    } finally {
      setLoading(false);
    }
  };

  // Update KYC status
  const updateKycStatus = async (id: number, status: string, reason?: string) => {
    try {
      setUpdating(true);
      const adminData = getAdminData();
      
      if (!adminData) {
        setError('Please login to update KYC status');
        return;
      }

      const requestBody: any = { verificationStatus: status };
      if (status === 'rejected' && reason) {
        requestBody.rejectionReason = reason;
      }

      const response = await fetch(`${API_BASE_URL}/kyc/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminData.token}`,
        },
        credentials: 'include',
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        throw new Error('Failed to update KYC status');
      }

      const data = await response.json();
      if (data.success) {
        // Refresh the list
        fetchKycRequests(currentPage, statusFilter);
        setShowModal(false);
        setSelectedRequest(null);
        setRejectionReason('');
        setError(null);
      } else {
        throw new Error(data.message || 'Failed to update KYC status');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred';
      setError(errorMessage);
      console.error('Error updating KYC status:', err);
    } finally {
      setUpdating(false);
    }
  };

  // Load KYC requests on component mount and when filters change
  useEffect(() => {
    fetchKycRequests(currentPage, statusFilter);
  }, [currentPage, statusFilter]);

  // Handle view request
  const handleViewRequest = (request: KYCRequest) => {
    setSelectedRequest(request);
    setShowModal(true);
  };

  // Handle status change
  const handleStatusChange = (status: string) => {
    if (selectedRequest) {
      if (status === 'rejected' && !rejectionReason.trim()) {
        setError('Please provide a rejection reason');
        return;
      }
      updateKycStatus(selectedRequest.id, status, rejectionReason);
    }
  };

  // Get status badge color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return '#f59e0b';
      case 'verified': return '#10b981';
      case 'rejected': return '#ef4444';
      case 'incomplete': return '#6b7280';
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
    filterContainer: {
      display: 'flex',
      gap: '1rem',
      alignItems: 'center'
    },
    select: {
      padding: '0.5rem',
      border: '1px solid #d1d5db',
      borderRadius: '0.375rem',
      fontSize: '0.875rem'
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
    statusBadge: (status: string) => ({
      display: 'inline-flex',
      alignItems: 'center',
      padding: '0.25rem 0.75rem',
      borderRadius: '9999px',
      fontSize: '0.75rem',
      fontWeight: '500',
      backgroundColor: `${getStatusColor(status)}20`,
      color: getStatusColor(status),
      textTransform: 'capitalize' as const
    }),
    button: {
      padding: '0.5rem 1rem',
      borderRadius: '0.375rem',
      fontSize: '0.875rem',
      fontWeight: '500',
      cursor: 'pointer',
      border: 'none',
      transition: 'all 0.2s'
    },
    viewButton: {
      backgroundColor: '#3b82f6',
      color: 'white'
    },
    approveButton: {
      backgroundColor: '#10b981',
      color: 'white'
    },
    rejectButton: {
      backgroundColor: '#ef4444',
      color: 'white'
    },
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
    textArea: {
      width: '100%',
      padding: '0.75rem',
      border: '1px solid #d1d5db',
      borderRadius: '0.375rem',
      fontSize: '0.875rem',
      resize: 'vertical' as const,
      minHeight: '80px'
    },
    buttonGroup: {
      display: 'flex',
      gap: '0.5rem',
      marginTop: '1rem'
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
        <div>Loading KYC requests...</div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>KYC Verification</h2>
        <div style={styles.filterContainer}>
          <label htmlFor="status-filter">Filter by status:</label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={styles.select}
          >
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
            <option value="incomplete">Incomplete</option>
            <option value="all">All</option>
          </select>
        </div>
      </div>

      {error && (
        <div style={styles.error}>
          <AlertCircle size={16} style={{ marginRight: '0.5rem', display: 'inline' }} />
          {error}
        </div>
      )}

      <div style={styles.card}>
        {kycRequests.length === 0 ? (
          <div style={styles.emptyState}>
            <p>No KYC requests found for the selected filter.</p>
          </div>
        ) : (
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Full Name</th>
                <th style={styles.th}>Email</th>
                <th style={styles.th}>Identity Type</th>
                <th style={styles.th}>Status</th>
                <th style={styles.th}>Submitted</th>
                <th style={styles.th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {kycRequests.map((request) => (
                <tr key={request.id}>
                  <td style={styles.td}>{request.fullName}</td>
                  <td style={styles.td}>{request.User.email}</td>
                  <td style={styles.td}>{request.identityType}</td>
                  <td style={styles.td}>
                    <span style={styles.statusBadge(request.verificationStatus)}>
                      {request.verificationStatus}
                    </span>
                  </td>
                  <td style={styles.td}>
                    {new Date(request.createdAt).toLocaleDateString()}
                  </td>
                  <td style={styles.td}>
                    <button
                      onClick={() => handleViewRequest(request)}
                      style={{ ...styles.button, ...styles.viewButton }}
                    >
                      <Eye size={16} style={{ marginRight: '0.25rem' }} />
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

      {/* Modal for viewing KYC details */}
      {showModal && selectedRequest && (
        <div style={styles.modal}>
          <div style={styles.modalContent}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>KYC Request Details</h3>
              <button
                onClick={() => setShowModal(false)}
                style={styles.closeButton}
              >
                ×
              </button>
            </div>

            <div style={styles.detailsGrid}>
              <div style={styles.detailItem}>
                <div style={styles.detailLabel}>Full Name</div>
                <div style={styles.detailValue}>{selectedRequest.fullName}</div>
              </div>
              <div style={styles.detailItem}>
                <div style={styles.detailLabel}>Email</div>
                <div style={styles.detailValue}>{selectedRequest.User.email}</div>
              </div>
              <div style={styles.detailItem}>
                <div style={styles.detailLabel}>Phone Number</div>
                <div style={styles.detailValue}>{selectedRequest.User.phoneNumber}</div>
              </div>
              <div style={styles.detailItem}>
                <div style={styles.detailLabel}>Nationality</div>
                <div style={styles.detailValue}>{selectedRequest.nationality}</div>
              </div>
              <div style={styles.detailItem}>
                <div style={styles.detailLabel}>Gender</div>
                <div style={styles.detailValue}>{selectedRequest.gender}</div>
              </div>
              <div style={styles.detailItem}>
                <div style={styles.detailLabel}>Date of Birth</div>
                <div style={styles.detailValue}>
                  {new Date(selectedRequest.dateOfBirth).toLocaleDateString()}
                </div>
              </div>
              <div style={styles.detailItem}>
                <div style={styles.detailLabel}>Identity Type</div>
                <div style={styles.detailValue}>{selectedRequest.identityType}</div>
              </div>
              <div style={styles.detailItem}>
                <div style={styles.detailLabel}>Identity Number</div>
                <div style={styles.detailValue}>{selectedRequest.identityNumber}</div>
              </div>
              <div style={styles.detailItem}>
                <div style={styles.detailLabel}>Status</div>
                <div style={styles.detailValue}>
                  <span style={styles.statusBadge(selectedRequest.verificationStatus)}>
                    {selectedRequest.verificationStatus}
                  </span>
                </div>
              </div>
              <div style={styles.detailItem}>
                <div style={styles.detailLabel}>Submitted</div>
                <div style={styles.detailValue}>
                  {new Date(selectedRequest.createdAt).toLocaleString()}
                </div>
              </div>
            </div>

            {selectedRequest.rejectionReason && (
              <div style={styles.detailItem}>
                <div style={styles.detailLabel}>Rejection Reason</div>
                <div style={styles.detailValue}>{selectedRequest.rejectionReason}</div>
              </div>
            )}

            {selectedRequest.documentPath && (
              <div style={styles.detailItem}>
                <div style={styles.detailLabel}>Document</div>
                <div style={styles.detailValue}>
                  <a
                    href={selectedRequest.documentPath}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#3b82f6', textDecoration: 'underline' }}
                  >
                    View Document
                  </a>
                </div>
              </div>
            )}

            {selectedRequest.verificationStatus === 'pending' && (
              <>
                <div style={styles.detailItem}>
                  <div style={styles.detailLabel}>Rejection Reason (if rejecting)</div>
                  <textarea
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Enter reason for rejection..."
                    style={styles.textArea}
                  />
                </div>

                <div style={styles.buttonGroup}>
                  <button
                    onClick={() => handleStatusChange('verified')}
                    disabled={updating}
                    style={{ ...styles.button, ...styles.approveButton }}
                  >
                    <Check size={16} style={{ marginRight: '0.25rem' }} />
                    {updating ? 'Updating...' : 'Approve'}
                  </button>
                  <button
                    onClick={() => handleStatusChange('rejected')}
                    disabled={updating}
                    style={{ ...styles.button, ...styles.rejectButton }}
                  >
                    <X size={16} style={{ marginRight: '0.25rem' }} />
                    {updating ? 'Updating...' : 'Reject'}
                  </button>
                  <button
                    onClick={() => handleStatusChange('incomplete')}
                    disabled={updating}
                    style={{ ...styles.button, backgroundColor: '#6b7280', color: 'white' }}
                  >
                    <Clock size={16} style={{ marginRight: '0.25rem' }} />
                    {updating ? 'Updating...' : 'Mark Incomplete'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default KYCVerification;