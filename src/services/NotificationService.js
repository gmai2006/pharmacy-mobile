// notificationService-fixed.js
/**
 * PWA Notification Service - Fixed Version with proper error handling
 * Handles browser notifications, push notifications, and in-app notifications
 * Now includes HTTPS/localhost checks and better error messages
 */

class NotificationService {
  constructor() {
    this.isSupported = this.checkNotificationSupport();
    this.permission = Notification.permission || 'default';
    this.serviceWorkerRegistration = null;
    this.inAppNotifications = [];
    this.notificationQueue = [];
    this.isProcessing = false;
    
    console.log('[NotificationService] Initialized');
    console.log('[NotificationService] Supported:', this.isSupported);
  }

  /**
   * Check if browser supports notifications
   */
  checkNotificationSupport() {
    return (
      'Notification' in window &&
      'serviceWorker' in navigator &&
      'PushManager' in window
    );
  }

  /**
   * Initialize notification service
   */
  async init() {
    if (!this.isSupported) {
      console.warn('[NotificationService] Notifications not supported in this browser');
      return false;
    }

    try {
      // Check if HTTPS or localhost
      const protocol = window.location.protocol;
      const hostname = window.location.hostname;
      const isSecure = 
        protocol === 'https:' || 
        hostname === 'localhost' ||
        hostname === '127.0.0.1';
      
      console.log('[NotificationService] Protocol:', protocol);
      console.log('[NotificationService] Hostname:', hostname);
      console.log('[NotificationService] Is Secure:', isSecure);
      
      if (!isSecure) {
        console.warn('[NotificationService] ⚠️ Service Worker requires HTTPS or localhost');
        console.warn('[NotificationService] Current URL:', window.location.href);
        console.warn('[NotificationService] Falling back to in-app notifications only');
        return true; // Still return true, app will work with in-app notifications
      }

      // Register service worker
      console.log('[NotificationService] Attempting to register Service Worker');
      console.log('[NotificationService] Registering from:', '/service-worker.js');
      
      this.serviceWorkerRegistration = await navigator.serviceWorker.register(
        '/service-worker.js'
      );
      
      console.log('[NotificationService] ✅ Service Worker registered successfully');
      console.log('[NotificationService] Scope:', this.serviceWorkerRegistration.scope);
      console.log('[NotificationService] Active:', this.serviceWorkerRegistration.active ? 'Yes' : 'No');
      
      return true;
    } catch (error) {
      console.error('[NotificationService] ❌ Service Worker registration failed');
      console.error('[NotificationService] Error name:', error.name);
      console.error('[NotificationService] Error message:', error.message);
      
      // Provide helpful hints based on error type
      if (error.name === 'SecurityError') {
        console.error('[NotificationService] 💡 FIX: Use HTTPS in production or localhost in development');
        console.error('[NotificationService]       If using localhost, verify you\'re using domain name not IP');
        console.error('[NotificationService]       Example: http://localhost:3000 (NOT http://127.0.0.1:3000)');
      } else if (error.name === 'TypeError' || error.message.includes('fetch')) {
        console.error('[NotificationService] 💡 FIX: Service Worker file not found');
        console.error('[NotificationService]       Make sure service-worker.js exists in public/ folder');
        console.error('[NotificationService]       File location: public/service-worker.js');
      } else if (error.name === 'InvalidStateError') {
        console.error('[NotificationService] 💡 FIX: Service Worker already registered');
        console.error('[NotificationService]       Try clearing browser cache and hard refreshing');
      }
      
      // Return true anyway - app will still work with in-app notifications only
      console.warn('[NotificationService] App will use in-app notifications as fallback');
      return true;
    }
  }

  /**
   * Request notification permission from user
   */
  async requestPermission() {
    if (!this.isSupported) {
      console.warn('[NotificationService] Notifications not supported');
      return false;
    }

    if (this.permission === 'granted') {
      console.log('[NotificationService] Permission already granted');
      return true;
    }

    if (this.permission === 'denied') {
      console.warn('[NotificationService] Notifications are denied by user');
      console.warn('[NotificationService] 💡 To enable: Browser settings → Permissions → Notifications');
      return false;
    }

    try {
      console.log('[NotificationService] Requesting notification permission');
      const permission = await Notification.requestPermission();
      this.permission = permission;
      console.log('[NotificationService] Permission result:', permission);
      return permission === 'granted';
    } catch (error) {
      console.error('[NotificationService] Error requesting permission:', error);
      return false;
    }
  }

  /**
   * Show browser notification
   */
  async showNotification(title, options = {}) {
    if (!this.isSupported) {
      console.log('[NotificationService] Not supported, using in-app instead');
      this.showInAppNotification(title, options);
      return;
    }

    // Request permission if not already granted
    if (this.permission !== 'granted') {
      const granted = await this.requestPermission();
      if (!granted) {
        console.log('[NotificationService] Using in-app notification (permission not granted)');
        this.showInAppNotification(title, options);
        return;
      }
    }

    const defaultOptions = {
      icon: '/icon-192x192.png',
      badge: '/badge-72x72.png',
      tag: 'pharmacy-notification',
      requireInteraction: false,
      ...options,
    };

    try {
      if (this.serviceWorkerRegistration) {
        console.log('[NotificationService] Showing browser notification via Service Worker');
        this.serviceWorkerRegistration.showNotification(title, defaultOptions);
      } else {
        console.log('[NotificationService] Service Worker not available, using Notification API');
        new Notification(title, defaultOptions);
      }
    } catch (error) {
      console.error('[NotificationService] Error showing notification:', error);
      this.showInAppNotification(title, options);
    }
  }

  /**
   * Show in-app notification (toast-like)
   */
  showInAppNotification(title, options = {}) {
    const notification = {
      id: Date.now(),
      title,
      message: options.body || '',
      type: options.type || 'info', // info, success, warning, error
      icon: options.icon,
      duration: options.duration !== undefined ? options.duration : 5000,
      action: options.action,
      timestamp: new Date(),
    };

    console.log('[NotificationService] Showing in-app notification:', title);
    this.inAppNotifications.push(notification);

    // Emit event for UI to display
    window.dispatchEvent(
      new CustomEvent('inAppNotification', { detail: notification })
    );

    // Auto-remove after duration
    if (notification.duration > 0) {
      setTimeout(() => {
        this.removeInAppNotification(notification.id);
      }, notification.duration);
    }

    return notification.id;
  }

  /**
   * Remove in-app notification
   */
  removeInAppNotification(id) {
    this.inAppNotifications = this.inAppNotifications.filter((n) => n.id !== id);
  }

  /**
   * Show prescription status notification
   */
  async showPrescriptionNotification(prescription, status) {
    const notificationMap = {
      SUBMITTED: {
        title: '💊 Prescription Received',
        body: `Your prescription has been received and queued for processing.`,
        type: 'info',
      },
      PROCESSING: {
        title: '⚙️ Processing Prescription',
        body: `We're verifying your prescription and checking with your insurance.`,
        type: 'info',
      },
      PENDING_INSURANCE: {
        title: '🔄 Checking Insurance',
        body: `Waiting for your insurance company to approve the prescription.`,
        type: 'info',
      },
      NEEDS_PRIOR_AUTH: {
        title: '⚠️ Prior Authorization Needed',
        body: `Your prescription needs prior authorization. We're contacting your doctor.`,
        type: 'warning',
        requireInteraction: true,
      },
      ON_HOLD: {
        title: '⏸️ Prescription On Hold',
        body: `We need more information to process your prescription. Please check your email.`,
        type: 'warning',
        requireInteraction: true,
      },
      APPROVED: {
        title: '✅ Prescription Approved',
        body: `Your prescription has been approved! We're preparing it now.`,
        type: 'success',
      },
      REJECTED: {
        title: '❌ Prescription Not Approved',
        body: `We were unable to fill your prescription. Please contact us for details.`,
        type: 'error',
        requireInteraction: true,
      },
      READY_FOR_PICKUP: {
        title: '🎉 Ready for Pickup',
        body: `Your prescription is ready to pick up at the pharmacy!`,
        type: 'success',
        requireInteraction: true,
      },
      DISPENSED: {
        title: '✨ Thank You!',
        body: `Your prescription has been dispensed. Thank you for your purchase!`,
        type: 'success',
      },
      SHIPPED: {
        title: '📦 On the Way',
        body: `Your prescription has been shipped! Track your package.`,
        type: 'info',
      },
      DELIVERED: {
        title: '📍 Delivered',
        body: `Your prescription has been delivered to your address.`,
        type: 'success',
      },
      COMPLETED: {
        title: '✅ Complete',
        body: `Your prescription transaction is complete.`,
        type: 'success',
      },
      EXPIRED: {
        title: '⏰ Prescription Expired',
        body: `Your prescription has expired. Contact your doctor for a new one.`,
        type: 'warning',
      },
      CANCELLED: {
        title: '🚫 Prescription Cancelled',
        body: `Your prescription has been cancelled.`,
        type: 'info',
      },
    };

    const notification = notificationMap[status];
    if (notification) {
      console.log('[NotificationService] Prescription status:', status);
      await this.showNotification(notification.title, {
        body: notification.body,
        type: notification.type,
        tag: `prescription-${prescription.id}`,
        data: {
          prescriptionId: prescription.id,
          status: status,
          url: `/prescriptions/${prescription.id}`,
        },
        requireInteraction: notification.requireInteraction || false,
      });
    }
  }

  /**
   * Show lab report notification
   */
  async showLabReportNotification(labReport, action = 'received') {
    const notificationMap = {
      received: {
        title: '🧪 Lab Report Received',
        body: `Your lab report is ready for review.`,
        type: 'info',
      },
      reviewed: {
        title: '📋 Lab Report Reviewed',
        body: `Your doctor has reviewed your lab results.`,
        type: 'success',
      },
      action_needed: {
        title: '⚠️ Lab Report - Action Needed',
        body: `Your lab report requires attention. Please review.`,
        type: 'warning',
        requireInteraction: true,
      },
    };

    const notification = notificationMap[action] || notificationMap.received;
    await this.showNotification(notification.title, {
      body: notification.body,
      type: notification.type,
      tag: `lab-report-${labReport.id}`,
      data: {
        labReportId: labReport.id,
        action: action,
        url: `/lab-reports/${labReport.id}`,
      },
      requireInteraction: notification.requireInteraction || false,
    });
  }

  /**
   * Show appointment notification
   */
  async showAppointmentNotification(appointment, type = 'reminder') {
    const notificationMap = {
      reminder: {
        title: '📅 Appointment Reminder',
        body: `Your appointment with ${appointment.provider} is tomorrow at ${appointment.time}.`,
        type: 'info',
      },
      confirmed: {
        title: '✅ Appointment Confirmed',
        body: `Your appointment with ${appointment.provider} has been confirmed.`,
        type: 'success',
      },
      cancelled: {
        title: '🚫 Appointment Cancelled',
        body: `Your appointment with ${appointment.provider} has been cancelled.`,
        type: 'warning',
      },
      rescheduled: {
        title: '📅 Appointment Rescheduled',
        body: `Your appointment has been rescheduled to ${appointment.newTime}.`,
        type: 'info',
      },
    };

    const notification = notificationMap[type] || notificationMap.reminder;
    await this.showNotification(notification.title, {
      body: notification.body,
      type: notification.type,
      tag: `appointment-${appointment.id}`,
      data: {
        appointmentId: appointment.id,
        type: type,
        url: `/appointments/${appointment.id}`,
      },
      requireInteraction: type !== 'reminder',
    });
  }

  /**
   * Show refill reminder notification
   */
  async showRefillReminderNotification(medication) {
    await this.showNotification('💊 Refill Reminder', {
      body: `It's time to refill your ${medication.name}. Tap to refill now.`,
      type: 'info',
      tag: `refill-${medication.id}`,
      data: {
        medicationId: medication.id,
        action: 'refill',
        url: `/refill/${medication.id}`,
      },
      requireInteraction: false,
    });
  }

  /**
   * Show urgent alert notification
   */
  async showUrgentAlert(title, message, actionUrl = null) {
    await this.showNotification(title, {
      body: message,
      type: 'error',
      requireInteraction: true,
      tag: 'urgent-alert',
      data: {
        url: actionUrl,
      },
    });
  }

  /**
   * Subscribe to push notifications
   */
  async subscribeToPush(vapidPublicKey) {
    if (!this.serviceWorkerRegistration) {
      console.error('[NotificationService] Service Worker not registered');
      return null;
    }

    try {
      const permission = await this.requestPermission();
      if (!permission) {
        console.warn('[NotificationService] Push notification permission denied');
        return null;
      }

      console.log('[NotificationService] Subscribing to push notifications');
      const subscription = await this.serviceWorkerRegistration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.urlBase64ToUint8Array(vapidPublicKey),
      });

      console.log('[NotificationService] Push subscription successful');
      return subscription;
    } catch (error) {
      console.error('[NotificationService] Error subscribing to push:', error);
      return null;
    }
  }

  /**
   * Unsubscribe from push notifications
   */
  async unsubscribeFromPush() {
    if (!this.serviceWorkerRegistration) {
      return false;
    }

    try {
      const subscription = await this.serviceWorkerRegistration.pushManager.getSubscription();
      if (subscription) {
        await subscription.unsubscribe();
        console.log('[NotificationService] Unsubscribed from push notifications');
        return true;
      }
      return false;
    } catch (error) {
      console.error('[NotificationService] Error unsubscribing from push:', error);
      return false;
    }
  }

  /**
   * Get current push subscription
   */
  async getPushSubscription() {
    if (!this.serviceWorkerRegistration) {
      return null;
    }

    try {
      return await this.serviceWorkerRegistration.pushManager.getSubscription();
    } catch (error) {
      console.error('[NotificationService] Error getting push subscription:', error);
      return null;
    }
  }

  /**
   * Convert VAPID public key to Uint8Array
   */
  urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/\-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  /**
   * Get all in-app notifications
   */
  getInAppNotifications() {
    return this.inAppNotifications;
  }

  /**
   * Clear all in-app notifications
   */
  clearAllNotifications() {
    this.inAppNotifications = [];
  }

  /**
   * Check if notifications are enabled
   */
  isNotificationsEnabled() {
    return this.isSupported && this.permission === 'granted';
  }

  /**
   * Get notification permission status
   */
  getPermissionStatus() {
    return this.permission;
  }
}

// Export singleton instance
const notificationService = new NotificationService();
export default notificationService;