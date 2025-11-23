// RefillSubscriptionScreen.jsx
/**
 * Refill Subscription Management Screen
 * Displays and manages medication refill subscriptions
 */

import React, { useState, useEffect } from 'react';
import refillSubscriptionService from './refillSubscriptionService';
import notificationService from './notificationService';
import './RefillSubscriptionScreen.css';

const RefillSubscriptionScreen = () => {
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('active'); // active, paused, history
  const [showNewSubscriptionModal, setShowNewSubscriptionModal] = useState(false);
  const [selectedSubscription, setSelectedSubscription] = useState(null);
  const [stats, setStats] = useState(null);
  const [upcomingRefills, setUpcomingRefills] = useState([]);

  const [formData, setFormData] = useState({
    prescriptionId: '',
    medicationName: '',
    dosage: '',
    quantity: '',
    refillFrequency: 'monthly',
    refillDaysBeforeExpiry: 7,
    reminderDaysBefore: 3,
    endDate: null,
    pharmacy: '',
    costPerRefill: 0,
    totalRefillsAllowed: null,
  });

  // Load subscriptions on mount
  useEffect(() => {
    loadSubscriptions();
    loadStats();
    loadUpcomingRefills();
  }, []);

  // Load subscriptions
  const loadSubscriptions = async () => {
    setLoading(true);
    try {
      const subs = await refillSubscriptionService.getSubscriptions();
      setSubscriptions(subs);
    } catch (error) {
      notificationService.showInAppNotification('❌ Error', {
        body: 'Failed to load subscriptions',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  // Load statistics
  const loadStats = async () => {
    try {
      const statistics = await refillSubscriptionService.getSubscriptionStats();
      setStats(statistics);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  // Load upcoming refills
  const loadUpcomingRefills = async () => {
    try {
      const refills = await refillSubscriptionService.getUpcomingRefills();
      setUpcomingRefills(refills.slice(0, 5)); // Show next 5
    } catch (error) {
      console.error('Error loading upcoming refills:', error);
    }
  };

  // Handle form input change
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'quantity' || name === 'refillDaysBeforeExpiry' || name === 'reminderDaysBefore' || name === 'costPerRefill'
        ? parseInt(value) || 0
        : value
    }));
  };

  // Create new subscription
  const handleCreateSubscription = async (e) => {
    e.preventDefault();

    if (!formData.medicationName || !formData.dosage || !formData.quantity) {
      notificationService.showInAppNotification('⚠️ Required Fields', {
        body: 'Please fill in all required fields',
        type: 'warning',
      });
      return;
    }

    setLoading(true);
    try {
      const subscription = await refillSubscriptionService.createSubscription(formData);
      setSubscriptions([...subscriptions, subscription]);
      setShowNewSubscriptionModal(false);
      
      // Reset form
      setFormData({
        prescriptionId: '',
        medicationName: '',
        dosage: '',
        quantity: '',
        refillFrequency: 'monthly',
        refillDaysBeforeExpiry: 7,
        reminderDaysBefore: 3,
        endDate: null,
        pharmacy: '',
        costPerRefill: 0,
        totalRefillsAllowed: null,
      });

      notificationService.showInAppNotification('✅ Subscription Created', {
        body: 'Refill subscription created successfully',
        type: 'success',
      });

      loadStats();
    } catch (error) {
      notificationService.showInAppNotification('❌ Error', {
        body: 'Failed to create subscription',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  // Pause subscription
  const handlePauseSubscription = async (subscriptionId) => {
    try {
      await refillSubscriptionService.pauseSubscription(subscriptionId);
      await loadSubscriptions();
      notificationService.showInAppNotification('⏸️ Subscription Paused', {
        body: 'Your refill subscription has been paused',
        type: 'success',
      });
    } catch (error) {
      notificationService.showInAppNotification('❌ Error', {
        body: 'Failed to pause subscription',
        type: 'error',
      });
    }
  };

  // Resume subscription
  const handleResumeSubscription = async (subscriptionId) => {
    try {
      await refillSubscriptionService.resumeSubscription(subscriptionId);
      await loadSubscriptions();
      notificationService.showInAppNotification('▶️ Subscription Resumed', {
        body: 'Your refill subscription has been resumed',
        type: 'success',
      });
    } catch (error) {
      notificationService.showInAppNotification('❌ Error', {
        body: 'Failed to resume subscription',
        type: 'error',
      });
    }
  };

  // Cancel subscription
  const handleCancelSubscription = async (subscriptionId) => {
    if (window.confirm('Are you sure you want to cancel this subscription?')) {
      try {
        await refillSubscriptionService.cancelSubscription(subscriptionId, 'User cancelled');
        await loadSubscriptions();
        notificationService.showInAppNotification('🚫 Subscription Cancelled', {
          body: 'Your refill subscription has been cancelled',
          type: 'success',
        });
      } catch (error) {
        notificationService.showInAppNotification('❌ Error', {
          body: 'Failed to cancel subscription',
          type: 'error',
        });
      }
    }
  };

  // Request manual refill
  const handleManualRefill = async (subscriptionId) => {
    setLoading(true);
    try {
      const refill = await refillSubscriptionService.requestManualRefill(subscriptionId);
      if (refill) {
        await loadSubscriptions();
        notificationService.showInAppNotification('✅ Refill Requested', {
          body: 'Your refill has been requested. You will receive a confirmation shortly.',
          type: 'success',
        });
      }
    } catch (error) {
      notificationService.showInAppNotification('❌ Error', {
        body: 'Failed to request refill',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  // Filter subscriptions by status
  const getFilteredSubscriptions = () => {
    switch (activeTab) {
      case 'active':
        return subscriptions.filter(s => s.status === 'ACTIVE');
      case 'paused':
        return subscriptions.filter(s => s.status === 'PAUSED');
      case 'history':
        return subscriptions.filter(s => s.status === 'CANCELLED');
      default:
        return subscriptions;
    }
  };

  const filteredSubscriptions = getFilteredSubscriptions();

  return (
    <div className="refill-subscription-screen">
      <div className="subscription-container">
        {/* Header */}
        <div className="subscription-header">
          <h1>💊 Refill Subscriptions</h1>
          <p className="subtitle">Manage automatic medication refills</p>
        </div>

        {/* Statistics */}
        {stats && (
          <div className="statistics-grid">
            <div className="stat-card">
              <div className="stat-icon">📋</div>
              <div className="stat-info">
                <div className="stat-label">Total Subscriptions</div>
                <div className="stat-value">{stats.totalSubscriptions}</div>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">✅</div>
              <div className="stat-info">
                <div className="stat-label">Active</div>
                <div className="stat-value">{stats.activeSubscriptions}</div>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">⏸️</div>
              <div className="stat-info">
                <div className="stat-label">Paused</div>
                <div className="stat-value">{stats.pausedSubscriptions}</div>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">💰</div>
              <div className="stat-info">
                <div className="stat-label">Money Saved</div>
                <div className="stat-value">${stats.totalMoneySaved.toFixed(2)}</div>
              </div>
            </div>
          </div>
        )}

        {/* Upcoming Refills Alert */}
        {upcomingRefills.length > 0 && (
          <div className="upcoming-refills-card">
            <div className="card-header">
              <h3>📅 Upcoming Refills</h3>
            </div>
            <div className="refills-list">
              {upcomingRefills.map(refill => (
                <div key={refill.id} className="refill-item">
                  <div className="refill-info">
                    <h4>{refill.medicationName}</h4>
                    <p>Due: {new Date(refill.nextRefillDate).toLocaleDateString()}</p>
                  </div>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => handleManualRefill(refill.subscriptionId)}
                  >
                    Request Now
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="subscription-tabs">
          <button
            className={`tab-button ${activeTab === 'active' ? 'active' : ''}`}
            onClick={() => setActiveTab('active')}
          >
            <span className="tab-icon">✅</span>
            Active ({subscriptions.filter(s => s.status === 'ACTIVE').length})
          </button>
          <button
            className={`tab-button ${activeTab === 'paused' ? 'active' : ''}`}
            onClick={() => setActiveTab('paused')}
          >
            <span className="tab-icon">⏸️</span>
            Paused ({subscriptions.filter(s => s.status === 'PAUSED').length})
          </button>
          <button
            className={`tab-button ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => setActiveTab('history')}
          >
            <span className="tab-icon">📋</span>
            History ({subscriptions.filter(s => s.status === 'CANCELLED').length})
          </button>
        </div>

        {/* Subscriptions List */}
        <div className="subscriptions-list">
          {loading ? (
            <div className="loading">Loading subscriptions...</div>
          ) : filteredSubscriptions.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">💊</div>
              <h3>No {activeTab} subscriptions</h3>
              <p>
                {activeTab === 'active'
                  ? 'Create a new refill subscription to get started'
                  : 'No subscriptions to display'}
              </p>
              {activeTab === 'active' && (
                <button
                  className="btn btn-primary"
                  onClick={() => setShowNewSubscriptionModal(true)}
                >
                  ➕ Create Subscription
                </button>
              )}
            </div>
          ) : (
            <div>
              {filteredSubscriptions.map(subscription => (
                <div key={subscription.id} className="subscription-card">
                  <div className="subscription-header-row">
                    <div className="subscription-info">
                      <h3>{subscription.medicationName}</h3>
                      <p className="dosage">{subscription.dosage}</p>
                      <p className="frequency">
                        Refill every {subscription.refillFrequency} • Qty: {subscription.quantity}
                      </p>
                    </div>
                    <div className="subscription-status">
                      <span className={`status-badge status-${subscription.status.toLowerCase()}`}>
                        {subscription.status}
                      </span>
                    </div>
                  </div>

                  <div className="subscription-details">
                    <div className="detail-item">
                      <label>Next Refill</label>
                      <p>
                        {subscription.nextRefillDate
                          ? new Date(subscription.nextRefillDate).toLocaleDateString()
                          : 'N/A'}
                      </p>
                    </div>
                    <div className="detail-item">
                      <label>Refills Used</label>
                      <p>
                        {subscription.refillsUsed}
                        {subscription.totalRefillsAllowed && `/${subscription.totalRefillsAllowed}`}
                      </p>
                    </div>
                    <div className="detail-item">
                      <label>Cost Per Refill</label>
                      <p>${subscription.costPerRefill.toFixed(2)}</p>
                    </div>
                    <div className="detail-item">
                      <label>Pharmacy</label>
                      <p>{subscription.pharmacy || 'Default'}</p>
                    </div>
                  </div>

                  <div className="subscription-actions">
                    {subscription.status === 'ACTIVE' && (
                      <>
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => handleManualRefill(subscription.id)}
                        >
                          🔄 Refill Now
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => handlePauseSubscription(subscription.id)}
                        >
                          ⏸️ Pause
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleCancelSubscription(subscription.id)}
                        >
                          🚫 Cancel
                        </button>
                      </>
                    )}

                    {subscription.status === 'PAUSED' && (
                      <>
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => handleResumeSubscription(subscription.id)}
                        >
                          ▶️ Resume
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleCancelSubscription(subscription.id)}
                        >
                          🚫 Cancel
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Create New Subscription Button */}
        {subscriptions.length > 0 && (
          <div className="create-button-container">
            <button
              className="btn btn-primary btn-lg"
              onClick={() => setShowNewSubscriptionModal(true)}
            >
              ➕ Add New Subscription
            </button>
          </div>
        )}
      </div>

      {/* New Subscription Modal */}
      {showNewSubscriptionModal && (
        <div className="modal-overlay" onClick={() => setShowNewSubscriptionModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Create New Refill Subscription</h2>
              <button
                className="modal-close"
                onClick={() => setShowNewSubscriptionModal(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateSubscription} className="subscription-form">
              <div className="form-section">
                <h3>Medication Details</h3>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="prescriptionId">Prescription ID *</label>
                    <input
                      type="text"
                      id="prescriptionId"
                      name="prescriptionId"
                      value={formData.prescriptionId}
                      onChange={handleInputChange}
                      placeholder="RX-123456"
                      className="form-input"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="medicationName">Medication Name *</label>
                    <input
                      type="text"
                      id="medicationName"
                      name="medicationName"
                      value={formData.medicationName}
                      onChange={handleInputChange}
                      placeholder="e.g., Aspirin"
                      className="form-input"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="dosage">Dosage *</label>
                    <input
                      type="text"
                      id="dosage"
                      name="dosage"
                      value={formData.dosage}
                      onChange={handleInputChange}
                      placeholder="e.g., 500mg"
                      className="form-input"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="quantity">Quantity *</label>
                    <input
                      type="number"
                      id="quantity"
                      name="quantity"
                      value={formData.quantity}
                      onChange={handleInputChange}
                      placeholder="30"
                      className="form-input"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="form-section">
                <h3>Refill Schedule</h3>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="refillFrequency">Refill Frequency *</label>
                    <select
                      id="refillFrequency"
                      name="refillFrequency"
                      value={formData.refillFrequency}
                      onChange={handleInputChange}
                      className="form-input"
                    >
                      <option value="weekly">Weekly</option>
                      <option value="biweekly">Bi-weekly</option>
                      <option value="monthly">Monthly</option>
                      <option value="quarterly">Quarterly</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="refillDaysBeforeExpiry">Days Before Refill</label>
                    <input
                      type="number"
                      id="refillDaysBeforeExpiry"
                      name="refillDaysBeforeExpiry"
                      value={formData.refillDaysBeforeExpiry}
                      onChange={handleInputChange}
                      min="1"
                      className="form-input"
                    />
                  </div>
                </div>
              </div>

              <div className="form-section">
                <h3>Notifications</h3>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="reminderDaysBefore">Reminder Days Before Refill</label>
                    <input
                      type="number"
                      id="reminderDaysBefore"
                      name="reminderDaysBefore"
                      value={formData.reminderDaysBefore}
                      onChange={handleInputChange}
                      min="1"
                      className="form-input"
                    />
                  </div>
                </div>
              </div>

              <div className="form-section">
                <h3>Optional Information</h3>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="pharmacy">Preferred Pharmacy</label>
                    <input
                      type="text"
                      id="pharmacy"
                      name="pharmacy"
                      value={formData.pharmacy}
                      onChange={handleInputChange}
                      placeholder="Main Street Pharmacy"
                      className="form-input"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="costPerRefill">Cost Per Refill</label>
                    <input
                      type="number"
                      id="costPerRefill"
                      name="costPerRefill"
                      value={formData.costPerRefill}
                      onChange={handleInputChange}
                      placeholder="0.00"
                      step="0.01"
                      className="form-input"
                    />
                  </div>
                </div>
              </div>

              <div className="form-actions">
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? '⏳ Creating...' : '✅ Create Subscription'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowNewSubscriptionModal(false)}
                  disabled={loading}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default RefillSubscriptionScreen;