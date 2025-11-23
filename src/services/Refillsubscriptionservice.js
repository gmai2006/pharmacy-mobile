// refillSubscriptionService.js
/**
 * Refill Subscription Service
 * Handles automatic medication refill subscriptions
 */

class RefillSubscriptionService {
  constructor() {
    this.subscriptions = [];
    this.refillHistory = [];
  }

  /**
   * Create a new refill subscription
   */
  async createSubscription(prescriptionData) {
    try {
      const subscription = {
        id: this.generateId(),
        prescriptionId: prescriptionData.prescriptionId,
        medicationName: prescriptionData.medicationName,
        dosage: prescriptionData.dosage,
        quantity: prescriptionData.quantity,
        refillFrequency: prescriptionData.refillFrequency, // 'weekly', 'biweekly', 'monthly', 'quarterly'
        refillDaysBeforeExpiry: prescriptionData.refillDaysBeforeExpiry || 7, // Refill 7 days before running out
        nextRefillDate: this.calculateNextRefillDate(prescriptionData),
        startDate: new Date(),
        endDate: prescriptionData.endDate || null, // null = ongoing
        status: 'ACTIVE', // ACTIVE, PAUSED, CANCELLED
        autoRefill: true,
        reminderEnabled: true,
        reminderDaysBefore: prescriptionData.reminderDaysBefore || 3,
        isAutomatic: true,
        pharmacy: prescriptionData.pharmacy,
        insurance: prescriptionData.insurance,
        costPerRefill: prescriptionData.costPerRefill,
        totalRefillsAllowed: prescriptionData.totalRefillsAllowed || null, // null = unlimited
        refillsUsed: 0,
        failedRefillAttempts: 0,
        lastRefillDate: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Save to server
      const response = await fetch('/api/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subscription),
      });

      if (response.ok) {
        const savedSubscription = await response.json();
        this.subscriptions.push(savedSubscription);
        console.log('Subscription created:', savedSubscription.id);
        return savedSubscription;
      } else {
        throw new Error('Failed to create subscription');
      }
    } catch (error) {
      console.error('Error creating subscription:', error);
      throw error;
    }
  }

  /**
   * Get all active subscriptions for user
   */
  async getSubscriptions() {
    try {
      const response = await fetch('/api/subscriptions');
      const subscriptions = await response.json();
      this.subscriptions = subscriptions;
      return subscriptions;
    } catch (error) {
      console.error('Error fetching subscriptions:', error);
      return [];
    }
  }

  /**
   * Get subscription by ID
   */
  async getSubscription(subscriptionId) {
    try {
      const response = await fetch(`/api/subscriptions/${subscriptionId}`);
      return await response.json();
    } catch (error) {
      console.error('Error fetching subscription:', error);
      return null;
    }
  }

  /**
   * Update subscription details
   */
  async updateSubscription(subscriptionId, updates) {
    try {
      const response = await fetch(`/api/subscriptions/${subscriptionId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });

      if (response.ok) {
        const updated = await response.json();
        const index = this.subscriptions.findIndex(s => s.id === subscriptionId);
        if (index !== -1) {
          this.subscriptions[index] = updated;
        }
        return updated;
      } else {
        throw new Error('Failed to update subscription');
      }
    } catch (error) {
      console.error('Error updating subscription:', error);
      throw error;
    }
  }

  /**
   * Pause subscription
   */
  async pauseSubscription(subscriptionId, pauseUntilDate = null) {
    return this.updateSubscription(subscriptionId, {
      status: 'PAUSED',
      pauseUntilDate: pauseUntilDate,
      updatedAt: new Date(),
    });
  }

  /**
   * Resume subscription
   */
  async resumeSubscription(subscriptionId) {
    return this.updateSubscription(subscriptionId, {
      status: 'ACTIVE',
      pauseUntilDate: null,
      updatedAt: new Date(),
    });
  }

  /**
   * Cancel subscription
   */
  async cancelSubscription(subscriptionId, reason = null) {
    return this.updateSubscription(subscriptionId, {
      status: 'CANCELLED',
      cancelledAt: new Date(),
      cancellationReason: reason,
      updatedAt: new Date(),
    });
  }

  /**
   * Process automatic refill
   */
  async processAutoRefill(subscriptionId) {
    try {
      const subscription = await this.getSubscription(subscriptionId);

      if (!subscription || subscription.status !== 'ACTIVE') {
        console.log('Subscription not active or not found');
        return null;
      }

      // Check if refill limit reached
      if (subscription.totalRefillsAllowed && 
          subscription.refillsUsed >= subscription.totalRefillsAllowed) {
        console.log('Refill limit reached');
        await this.cancelSubscription(subscriptionId, 'Refill limit reached');
        return null;
      }

      // Process refill
      const refill = {
        id: this.generateId(),
        subscriptionId: subscriptionId,
        prescriptionId: subscription.prescriptionId,
        medicationName: subscription.medicationName,
        dosage: subscription.dosage,
        quantity: subscription.quantity,
        refillDate: new Date(),
        status: 'PROCESSING', // PROCESSING, COMPLETED, FAILED
        pharmacy: subscription.pharmacy,
        costAmount: subscription.costPerRefill,
        paymentMethod: 'Insurance',
        trackingNumber: null,
        estimatedDelivery: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days
      };

      // Save refill
      const response = await fetch(`/api/subscriptions/${subscriptionId}/refills`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(refill),
      });

      if (response.ok) {
        const savedRefill = await response.json();

        // Update subscription
        await this.updateSubscription(subscriptionId, {
          lastRefillDate: new Date(),
          nextRefillDate: this.calculateNextRefillDate({
            refillFrequency: subscription.refillFrequency,
          }),
          refillsUsed: subscription.refillsUsed + 1,
          failedRefillAttempts: 0,
        });

        this.refillHistory.push(savedRefill);
        console.log('Refill processed successfully');
        return savedRefill;
      } else {
        throw new Error('Failed to process refill');
      }
    } catch (error) {
      console.error('Error processing auto refill:', error);
      
      // Increment failed attempts
      const subscription = await this.getSubscription(subscriptionId);
      const failedAttempts = (subscription.failedRefillAttempts || 0) + 1;
      
      await this.updateSubscription(subscriptionId, {
        failedRefillAttempts: failedAttempts,
      });

      // Cancel if too many failures
      if (failedAttempts >= 3) {
        await this.cancelSubscription(subscriptionId, 'Multiple failed refill attempts');
      }

      return null;
    }
  }

  /**
   * Request manual refill
   */
  async requestManualRefill(subscriptionId) {
    try {
      console.log('Requesting manual refill for subscription:', subscriptionId);
      return await this.processAutoRefill(subscriptionId);
    } catch (error) {
      console.error('Error requesting manual refill:', error);
      throw error;
    }
  }

  /**
   * Get refill history for subscription
   */
  async getRefillHistory(subscriptionId) {
    try {
      const response = await fetch(`/api/subscriptions/${subscriptionId}/refills`);
      const history = await response.json();
      return history;
    } catch (error) {
      console.error('Error fetching refill history:', error);
      return [];
    }
  }

  /**
   * Get upcoming refills
   */
  async getUpcomingRefills() {
    try {
      const response = await fetch('/api/refills/upcoming');
      return await response.json();
    } catch (error) {
      console.error('Error fetching upcoming refills:', error);
      return [];
    }
  }

  /**
   * Calculate next refill date based on frequency
   */
  calculateNextRefillDate(subscriptionData) {
    const today = new Date();
    const frequency = subscriptionData.refillFrequency;
    let daysToAdd = 0;

    switch (frequency) {
      case 'weekly':
        daysToAdd = 7;
        break;
      case 'biweekly':
        daysToAdd = 14;
        break;
      case 'monthly':
        daysToAdd = 30;
        break;
      case 'quarterly':
        daysToAdd = 90;
        break;
      default:
        daysToAdd = 30; // Default to monthly
    }

    const nextRefillDate = new Date(today);
    nextRefillDate.setDate(nextRefillDate.getDate() + daysToAdd);
    return nextRefillDate;
  }

  /**
   * Check if refill is due soon
   */
  isRefillDueSoon(subscription, daysThreshold = 3) {
    if (!subscription.nextRefillDate) return false;

    const today = new Date();
    const nextRefill = new Date(subscription.nextRefillDate);
    const daysUntilRefill = Math.floor((nextRefill - today) / (1000 * 60 * 60 * 24));

    return daysUntilRefill <= daysThreshold && daysUntilRefill > 0;
  }

  /**
   * Get subscriptions needing refill
   */
  async getSubscriptionsNeedingRefill() {
    try {
      const subscriptions = await this.getSubscriptions();
      const today = new Date();

      return subscriptions.filter(sub => {
        if (sub.status !== 'ACTIVE') return false;
        if (!sub.nextRefillDate) return false;

        const nextRefill = new Date(sub.nextRefillDate);
        return nextRefill <= today;
      });
    } catch (error) {
      console.error('Error getting subscriptions needing refill:', error);
      return [];
    }
  }

  /**
   * Update refill frequency
   */
  async updateRefillFrequency(subscriptionId, newFrequency) {
    const nextRefillDate = this.calculateNextRefillDate({
      refillFrequency: newFrequency,
    });

    return this.updateSubscription(subscriptionId, {
      refillFrequency: newFrequency,
      nextRefillDate: nextRefillDate,
      updatedAt: new Date(),
    });
  }

  /**
   * Toggle auto-refill
   */
  async toggleAutoRefill(subscriptionId, enabled) {
    return this.updateSubscription(subscriptionId, {
      autoRefill: enabled,
      updatedAt: new Date(),
    });
  }

  /**
   * Toggle reminder notifications
   */
  async toggleReminder(subscriptionId, enabled) {
    return this.updateSubscription(subscriptionId, {
      reminderEnabled: enabled,
      updatedAt: new Date(),
    });
  }

  /**
   * Update reminder days before
   */
  async updateReminderDaysBefore(subscriptionId, daysBefore) {
    return this.updateSubscription(subscriptionId, {
      reminderDaysBefore: daysBefore,
      updatedAt: new Date(),
    });
  }

  /**
   * Get subscription statistics
   */
  async getSubscriptionStats() {
    try {
      const subscriptions = await this.getSubscriptions();

      return {
        totalSubscriptions: subscriptions.length,
        activeSubscriptions: subscriptions.filter(s => s.status === 'ACTIVE').length,
        pausedSubscriptions: subscriptions.filter(s => s.status === 'PAUSED').length,
        cancelledSubscriptions: subscriptions.filter(s => s.status === 'CANCELLED').length,
        totalMoneySaved: subscriptions.reduce((sum, s) => sum + (s.costPerRefill || 0) * s.refillsUsed, 0),
        nextRefillDue: subscriptions
          .filter(s => s.status === 'ACTIVE' && s.nextRefillDate)
          .sort((a, b) => new Date(a.nextRefillDate) - new Date(b.nextRefillDate))
          .slice(0, 1),
      };
    } catch (error) {
      console.error('Error getting subscription stats:', error);
      return null;
    }
  }

  /**
   * Generate unique ID
   */
  generateId() {
    return `SUB-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}

// Export singleton instance
const refillSubscriptionService = new RefillSubscriptionService();
export default refillSubscriptionService;