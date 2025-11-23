// NotificationContainer.jsx
/**
 * React Component for displaying in-app notifications (toast/snackbar style)
 * Works with NotificationService
 */

import React, { useState, useEffect } from 'react';
import './NotificationContainer.css';

/**
 * Notification Toast Component
 */
const NotificationToast = ({ notification, onRemove }) => {
  useEffect(() => {
    if (notification.duration > 0) {
      const timer = setTimeout(() => {
        onRemove(notification.id);
      }, notification.duration);
      return () => clearTimeout(timer);
    }
  }, [notification, onRemove]);

  return (
    <div className={`notification-toast notification-${notification.type}`}>
      <div className="notification-content">
        {notification.icon && (
          <img src={notification.icon} alt="" className="notification-icon" />
        )}
        <div className="notification-text">
          <div className="notification-title">{notification.title}</div>
          {notification.message && (
            <div className="notification-message">{notification.message}</div>
          )}
        </div>
      </div>
      <button
        className="notification-close"
        onClick={() => onRemove(notification.id)}
        aria-label="Close notification"
      >
        ×
      </button>
    </div>
  );
};

/**
 * Notification Container Component
 * Displays all in-app notifications
 */
export const NotificationContainer = () => {
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    // Listen for in-app notifications
    const handleNotification = (event) => {
      setNotifications((prev) => [...prev, event.detail]);
    };

    window.addEventListener('inAppNotification', handleNotification);

    return () => {
      window.removeEventListener('inAppNotification', handleNotification);
    };
  }, []);

  const removeNotification = (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  return (
    <div className="notification-container">
      {notifications.map((notification) => (
        <NotificationToast
          key={notification.id}
          notification={notification}
          onRemove={removeNotification}
        />
      ))}
    </div>
  );
};

export default NotificationContainer;