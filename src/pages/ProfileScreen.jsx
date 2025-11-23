// ProfileScreen.jsx
/**
 * User Profile Screen Component
 * Displays and manages user profile information, preferences, and settings
 */

import React, { useState, useEffect } from 'react';
import './Profilescreen.css';

const ProfileScreen = () => {
  const [profile, setProfile] = useState({
    firstName: 'John',
    lastName: 'Doe',
    email: 'john.doe@example.com',
    phone: '(555) 123-4567',
    dateOfBirth: '1990-05-15',
    address: '123 Main St',
    city: 'Springfield',
    state: 'IL',
    zipCode: '62701',
    insuranceProvider: 'Blue Cross',
    insurancePolicyNumber: 'BC123456789',
    pharmacyName: 'Main Street Pharmacy',
    pharmacyPhone: '(555) 987-6543',
    avatar: 'https://via.placeholder.com/150',
  });

  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState(profile);
  const [activeTab, setActiveTab] = useState('personal');
  const [notifications, setNotifications] = useState({
    prescriptionUpdates: true,
    labReports: true,
    appointments: true,
    refillReminders: true,
    promotions: false,
  });
  const [saving, setSaving] = useState(false);

  // Handle edit mode
  const handleEditClick = () => {
    setEditData(profile);
    setIsEditing(true);
  };

  // Handle input change
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setEditData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Handle avatar change
  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setEditData((prev) => ({
          ...prev,
          avatar: event.target.result,
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  // Save profile changes
  const handleSave = async () => {
    setSaving(true);
    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000));
      setProfile(editData);
      setIsEditing(false);
      // Show success notification
      console.log('Profile saved successfully');
    } catch (error) {
      console.error('Failed to save profile:', error);
    } finally {
      setSaving(false);
    }
  };

  // Handle notification preference changes
  const handleNotificationChange = (e) => {
    const { name, checked } = e.target;
    setNotifications((prev) => ({
      ...prev,
      [name]: checked,
    }));
  };

  // Save notification preferences
  const handleSaveNotifications = async () => {
    setSaving(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 500));
      console.log('Notification preferences saved');
    } catch (error) {
      console.error('Failed to save preferences:', error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="profile-screen">
      <div className="profile-container">
        {/* Header */}
        <div className="profile-header">
          <h1>My Profile</h1>
          <p className="profile-subtitle">Manage your account and preferences</p>
        </div>

        {/* Tab Navigation */}
        <div className="profile-tabs">
          <button
            className={`tab-button ${activeTab === 'personal' ? 'active' : ''}`}
            onClick={() => setActiveTab('personal')}
          >
            <span className="tab-icon">👤</span>
            Personal Info
          </button>
          <button
            className={`tab-button ${activeTab === 'insurance' ? 'active' : ''}`}
            onClick={() => setActiveTab('insurance')}
          >
            <span className="tab-icon">🏥</span>
            Insurance
          </button>
          <button
            className={`tab-button ${activeTab === 'pharmacy' ? 'active' : ''}`}
            onClick={() => setActiveTab('pharmacy')}
          >
            <span className="tab-icon">💊</span>
            Pharmacy
          </button>
          <button
            className={`tab-button ${activeTab === 'notifications' ? 'active' : ''}`}
            onClick={() => setActiveTab('notifications')}
          >
            <span className="tab-icon">🔔</span>
            Notifications
          </button>
        </div>

        {/* Content */}
        <div className="profile-content">
          {/* Personal Information Tab */}
          {activeTab === 'personal' && (
            <div className="tab-content">
              <div className="profile-card">
                <div className="card-header">
                  <h2>Personal Information</h2>
                  {!isEditing && (
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={handleEditClick}
                    >
                      ✏️ Edit
                    </button>
                  )}
                </div>

                {/* Avatar Section */}
                <div className="avatar-section">
                  <div className="avatar-container">
                    <img
                      src={isEditing ? editData.avatar : profile.avatar}
                      alt="Profile"
                      className="avatar-image"
                    />
                    {isEditing && (
                      <label className="avatar-upload">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleAvatarChange}
                          className="avatar-input"
                        />
                        <span className="upload-icon">📷</span>
                      </label>
                    )}
                  </div>
                  <div className="avatar-info">
                    <h3>{profile.firstName} {profile.lastName}</h3>
                    <p>{profile.email}</p>
                  </div>
                </div>

                {/* Form Fields */}
                <div className="form-section">
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="firstName">First Name</label>
                      {isEditing ? (
                        <input
                          type="text"
                          id="firstName"
                          name="firstName"
                          value={editData.firstName}
                          onChange={handleInputChange}
                          className="form-input"
                        />
                      ) : (
                        <p className="form-value">{profile.firstName}</p>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor="lastName">Last Name</label>
                      {isEditing ? (
                        <input
                          type="text"
                          id="lastName"
                          name="lastName"
                          value={editData.lastName}
                          onChange={handleInputChange}
                          className="form-input"
                        />
                      ) : (
                        <p className="form-value">{profile.lastName}</p>
                      )}
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="email">Email</label>
                      {isEditing ? (
                        <input
                          type="email"
                          id="email"
                          name="email"
                          value={editData.email}
                          onChange={handleInputChange}
                          className="form-input"
                        />
                      ) : (
                        <p className="form-value">{profile.email}</p>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor="phone">Phone</label>
                      {isEditing ? (
                        <input
                          type="tel"
                          id="phone"
                          name="phone"
                          value={editData.phone}
                          onChange={handleInputChange}
                          className="form-input"
                        />
                      ) : (
                        <p className="form-value">{profile.phone}</p>
                      )}
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="dateOfBirth">Date of Birth</label>
                      {isEditing ? (
                        <input
                          type="date"
                          id="dateOfBirth"
                          name="dateOfBirth"
                          value={editData.dateOfBirth}
                          onChange={handleInputChange}
                          className="form-input"
                        />
                      ) : (
                        <p className="form-value">
                          {new Date(profile.dateOfBirth).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="address">Address</label>
                    {isEditing ? (
                      <input
                        type="text"
                        id="address"
                        name="address"
                        value={editData.address}
                        onChange={handleInputChange}
                        className="form-input"
                      />
                    ) : (
                      <p className="form-value">{profile.address}</p>
                    )}
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="city">City</label>
                      {isEditing ? (
                        <input
                          type="text"
                          id="city"
                          name="city"
                          value={editData.city}
                          onChange={handleInputChange}
                          className="form-input"
                        />
                      ) : (
                        <p className="form-value">{profile.city}</p>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor="state">State</label>
                      {isEditing ? (
                        <input
                          type="text"
                          id="state"
                          name="state"
                          value={editData.state}
                          onChange={handleInputChange}
                          className="form-input"
                        />
                      ) : (
                        <p className="form-value">{profile.state}</p>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor="zipCode">ZIP Code</label>
                      {isEditing ? (
                        <input
                          type="text"
                          id="zipCode"
                          name="zipCode"
                          value={editData.zipCode}
                          onChange={handleInputChange}
                          className="form-input"
                        />
                      ) : (
                        <p className="form-value">{profile.zipCode}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                {isEditing && (
                  <div className="form-actions">
                    <button
                      className="btn btn-primary"
                      onClick={handleSave}
                      disabled={saving}
                    >
                      {saving ? '💾 Saving...' : '💾 Save Changes'}
                    </button>
                    <button
                      className="btn btn-secondary"
                      onClick={() => setIsEditing(false)}
                      disabled={saving}
                    >
                      ✕ Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Insurance Tab */}
          {activeTab === 'insurance' && (
            <div className="tab-content">
              <div className="profile-card">
                <div className="card-header">
                  <h2>Insurance Information</h2>
                </div>

                <div className="info-grid">
                  <div className="info-item">
                    <label>Provider</label>
                    <p>{profile.insuranceProvider}</p>
                  </div>
                  <div className="info-item">
                    <label>Policy Number</label>
                    <p>{profile.insurancePolicyNumber}</p>
                  </div>
                </div>

                <div className="action-buttons">
                  <button className="btn btn-primary">📝 Update Insurance</button>
                  <button className="btn btn-secondary">📄 View Documents</button>
                </div>
              </div>
            </div>
          )}

          {/* Pharmacy Tab */}
          {activeTab === 'pharmacy' && (
            <div className="tab-content">
              <div className="profile-card">
                <div className="card-header">
                  <h2>Preferred Pharmacy</h2>
                </div>

                <div className="info-grid">
                  <div className="info-item">
                    <label>Pharmacy Name</label>
                    <p>{profile.pharmacyName}</p>
                  </div>
                  <div className="info-item">
                    <label>Phone Number</label>
                    <p>{profile.pharmacyPhone}</p>
                  </div>
                </div>

                <div className="action-buttons">
                  <button className="btn btn-primary">🔍 Change Pharmacy</button>
                  <button className="btn btn-secondary">📍 View Location</button>
                </div>
              </div>
            </div>
          )}

          {/* Notifications Tab */}
          {activeTab === 'notifications' && (
            <div className="tab-content">
              <div className="profile-card">
                <div className="card-header">
                  <h2>Notification Preferences</h2>
                  <p className="subtitle">Control how we communicate with you</p>
                </div>

                <div className="notifications-list">
                  <div className="notification-item">
                    <div className="notification-info">
                      <h3>💊 Prescription Updates</h3>
                      <p>Get updates about your prescription status</p>
                    </div>
                    <label className="switch">
                      <input
                        type="checkbox"
                        name="prescriptionUpdates"
                        checked={notifications.prescriptionUpdates}
                        onChange={handleNotificationChange}
                      />
                      <span className="slider"></span>
                    </label>
                  </div>

                  <div className="notification-item">
                    <div className="notification-info">
                      <h3>🧪 Lab Reports</h3>
                      <p>Get notified when lab reports are available</p>
                    </div>
                    <label className="switch">
                      <input
                        type="checkbox"
                        name="labReports"
                        checked={notifications.labReports}
                        onChange={handleNotificationChange}
                      />
                      <span className="slider"></span>
                    </label>
                  </div>

                  <div className="notification-item">
                    <div className="notification-info">
                      <h3>📅 Appointments</h3>
                      <p>Get appointment reminders and updates</p>
                    </div>
                    <label className="switch">
                      <input
                        type="checkbox"
                        name="appointments"
                        checked={notifications.appointments}
                        onChange={handleNotificationChange}
                      />
                      <span className="slider"></span>
                    </label>
                  </div>

                  <div className="notification-item">
                    <div className="notification-info">
                      <h3>💊 Refill Reminders</h3>
                      <p>Get reminders when it's time to refill medications</p>
                    </div>
                    <label className="switch">
                      <input
                        type="checkbox"
                        name="refillReminders"
                        checked={notifications.refillReminders}
                        onChange={handleNotificationChange}
                      />
                      <span className="slider"></span>
                    </label>
                  </div>

                  <div className="notification-item">
                    <div className="notification-info">
                      <h3>📢 Promotions</h3>
                      <p>Get special offers and promotions</p>
                    </div>
                    <label className="switch">
                      <input
                        type="checkbox"
                        name="promotions"
                        checked={notifications.promotions}
                        onChange={handleNotificationChange}
                      />
                      <span className="slider"></span>
                    </label>
                  </div>
                </div>

                <div className="action-buttons">
                  <button
                    className="btn btn-primary"
                    onClick={handleSaveNotifications}
                    disabled={saving}
                  >
                    {saving ? '💾 Saving...' : '💾 Save Preferences'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfileScreen;