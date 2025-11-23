// service-worker-fixed.js
/**
 * Service Worker - Fixed Version
 * Handles background sync, push notifications, and offline functionality
 * With proper error handling and logging
 */

// Service Worker version for cache busting
const SW_VERSION = '1.0.0';
const CACHE_NAME = `pharmacy-app-v${SW_VERSION}`;
const URLS_TO_CACHE = [
  '/',
  '/index.html',
  '/styles.css',
  '/app.js',
  '/notificationService.js',
  '/manifest.json',
];

console.log('[ServiceWorker] Loading Service Worker Version:', SW_VERSION);

// ============================================
// INSTALL EVENT
// ============================================
self.addEventListener('install', (event) => {
  console.log('[ServiceWorker] Install event triggered');
  
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => {
        console.log('[ServiceWorker] Opened cache:', CACHE_NAME);
        
        // Try to cache URLs, but don't fail if some fail
        return Promise.allSettled(
          URLS_TO_CACHE.map((url) =>
            cache.add(url).catch((error) => {
              console.warn(`[ServiceWorker] Failed to cache ${url}:`, error);
              return null;
            })
          )
        );
      })
      .then(() => {
        console.log('[ServiceWorker] Cache populated');
        return self.skipWaiting(); // Activate immediately
      })
      .catch((error) => {
        console.error('[ServiceWorker] Install failed:', error);
      })
  );
});

// ============================================
// ACTIVATE EVENT
// ============================================
self.addEventListener('activate', (event) => {
  console.log('[ServiceWorker] Activate event triggered');
  
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        console.log('[ServiceWorker] Available caches:', cacheNames);
        
        return Promise.all(
          cacheNames.map((cacheName) => {
            // Delete old caches
            if (cacheName !== CACHE_NAME && cacheName.startsWith('pharmacy-app-')) {
              console.log('[ServiceWorker] Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
            return Promise.resolve();
          })
        );
      })
      .then(() => {
        console.log('[ServiceWorker] Cache cleanup complete');
        return self.clients.claim(); // Take control immediately
      })
      .catch((error) => {
        console.error('[ServiceWorker] Activation failed:', error);
      })
  );
});

// ============================================
// FETCH EVENT
// ============================================
self.addEventListener('fetch', (event) => {
  // Skip non-GET requests
  if (event.request.method !== 'GET') {
    return;
  }

  // Skip chrome extensions
  if (event.request.url.startsWith('chrome-extension://')) {
    return;
  }

  event.respondWith(
    caches
      .match(event.request)
      .then((response) => {
        if (response) {
          console.log('[ServiceWorker] Serving from cache:', event.request.url);
          return response;
        }

        return fetch(event.request)
          .then((response) => {
            // Don't cache error responses
            if (!response || response.status !== 200 || response.type === 'error') {
              return response;
            }

            // Clone and cache successful responses
            const responseToCache = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseToCache).catch((error) => {
                console.warn('[ServiceWorker] Failed to cache response:', error);
              });
            });

            return response;
          })
          .catch((error) => {
            console.warn('[ServiceWorker] Fetch failed for:', event.request.url, error);
            // Return offline page or cached version
            return caches
              .match('/offline.html')
              .then((response) => response || new Response('Offline'))
              .catch(() => new Response('Offline'));
          });
      })
      .catch((error) => {
        console.error('[ServiceWorker] Cache match failed:', error);
        return new Response('Error', { status: 500 });
      })
  );
});

// ============================================
// PUSH NOTIFICATION EVENT
// ============================================
self.addEventListener('push', (event) => {
  console.log('[ServiceWorker] Push notification received:', event);

  let notificationData = {
    title: 'Pharmacy Alert',
    options: {
      icon: '/icon-192x192.png',
      badge: '/badge-72x72.png',
      tag: 'pharmacy-notification',
    },
  };

  if (event.data) {
    try {
      notificationData = event.data.json();
      console.log('[ServiceWorker] Parsed push data:', notificationData);
    } catch (error) {
      console.warn('[ServiceWorker] Failed to parse push data:', error);
      notificationData.options.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration
      .showNotification(notificationData.title, {
        icon: '/icon-192x192.png',
        badge: '/badge-72x72.png',
        tag: 'pharmacy-notification',
        ...notificationData.options,
      })
      .catch((error) => {
        console.error('[ServiceWorker] Failed to show notification:', error);
      })
  );
});

// ============================================
// NOTIFICATION CLICK EVENT
// ============================================
self.addEventListener('notificationclick', (event) => {
  console.log('[ServiceWorker] Notification clicked:', event.notification);

  event.notification.close();

  const urlToOpen = event.notification.data?.url || '/';

  event.waitUntil(
    clients
      .matchAll({
        type: 'window',
        includeUncontrolled: true,
      })
      .then((clientList) => {
        // Check if URL is already open
        for (let i = 0; i < clientList.length; i++) {
          const client = clientList[i];
          if (client.url === urlToOpen && 'focus' in client) {
            console.log('[ServiceWorker] Focusing existing window');
            return client.focus();
          }
        }

        // Open new window
        if (clients.openWindow) {
          console.log('[ServiceWorker] Opening new window:', urlToOpen);
          return clients.openWindow(urlToOpen);
        }

        return null;
      })
      .catch((error) => {
        console.error('[ServiceWorker] Failed to handle notification click:', error);
      })
  );
});

// ============================================
// NOTIFICATION CLOSE EVENT
// ============================================
self.addEventListener('notificationclose', (event) => {
  console.log('[ServiceWorker] Notification closed:', event.notification);
});

// ============================================
// SYNC EVENT
// ============================================
self.addEventListener('sync', (event) => {
  console.log('[ServiceWorker] Background sync event:', event.tag);

  if (event.tag === 'sync-prescriptions') {
    event.waitUntil(syncPrescriptions());
  } else if (event.tag === 'sync-notifications') {
    event.waitUntil(syncNotifications());
  }
});

// ============================================
// PERIODIC SYNC EVENT
// ============================================
self.addEventListener('periodicsync', (event) => {
  console.log('[ServiceWorker] Periodic sync event:', event.tag);

  if (event.tag === 'update-prescriptions') {
    event.waitUntil(updatePrescriptions());
  }
});

// ============================================
// SYNC HELPER FUNCTIONS
// ============================================

async function syncPrescriptions() {
  try {
    console.log('[ServiceWorker] Syncing prescriptions...');
    const response = await fetch('/api/prescriptions/sync');
    const data = await response.json();
    console.log('[ServiceWorker] Prescriptions synced:', data);
    return data;
  } catch (error) {
    console.error('[ServiceWorker] Error syncing prescriptions:', error);
    throw error;
  }
}

async function syncNotifications() {
  try {
    console.log('[ServiceWorker] Syncing notifications...');
    const response = await fetch('/api/notifications/sync');
    const data = await response.json();
    console.log('[ServiceWorker] Notifications synced:', data);
    return data;
  } catch (error) {
    console.error('[ServiceWorker] Error syncing notifications:', error);
    throw error;
  }
}

async function updatePrescriptions() {
  try {
    console.log('[ServiceWorker] Updating prescriptions...');
    const response = await fetch('/api/prescriptions/status');
    const prescriptions = await response.json();

    for (const prescription of prescriptions) {
      const cachedStatus = await getCachedPrescriptionStatus(prescription.id);
      if (cachedStatus && cachedStatus !== prescription.status) {
        console.log('[ServiceWorker] Status changed:', prescription.id);
        await showStatusChangeNotification(prescription);
      }
      await cachePrescriptionStatus(prescription.id, prescription.status);
    }
  } catch (error) {
    console.error('[ServiceWorker] Error updating prescriptions:', error);
  }
}

// ============================================
// DATABASE HELPERS
// ============================================

async function getCachedPrescriptionStatus(prescriptionId) {
  try {
    const db = await openIndexedDB();
    const tx = db.transaction('prescriptions', 'readonly');
    const store = tx.objectStore('prescriptions');
    const request = store.get(prescriptionId);

    return new Promise((resolve) => {
      request.onsuccess = () => {
        resolve(request.result?.status);
      };
      request.onerror = () => {
        console.error('[ServiceWorker] Failed to get cached status');
        resolve(null);
      };
    });
  } catch (error) {
    console.error('[ServiceWorker] Error getting cached status:', error);
    return null;
  }
}

async function cachePrescriptionStatus(prescriptionId, status) {
  try {
    const db = await openIndexedDB();
    const tx = db.transaction('prescriptions', 'readwrite');
    const store = tx.objectStore('prescriptions');
    store.put({ id: prescriptionId, status, updatedAt: new Date() });
  } catch (error) {
    console.error('[ServiceWorker] Error caching status:', error);
  }
}

async function openIndexedDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('PharmacyDB', 1);

    request.onerror = () => {
      console.error('[ServiceWorker] Failed to open IndexedDB');
      reject(request.error);
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('prescriptions')) {
        console.log('[ServiceWorker] Creating prescriptions object store');
        db.createObjectStore('prescriptions', { keyPath: 'id' });
      }
    };
  });
}

async function showStatusChangeNotification(prescription) {
  const notificationTitle = `Prescription Status Update: ${prescription.status}`;
  const notificationOptions = {
    icon: '/icon-192x192.png',
    badge: '/badge-72x72.png',
    tag: `prescription-${prescription.id}`,
    data: {
      prescriptionId: prescription.id,
      url: `/prescriptions/${prescription.id}`,
    },
  };

  try {
    await self.registration.showNotification(notificationTitle, notificationOptions);
    console.log('[ServiceWorker] Status notification shown');
  } catch (error) {
    console.error('[ServiceWorker] Failed to show status notification:', error);
  }
}

// ============================================
// MESSAGE HANDLING
// ============================================

self.addEventListener('message', (event) => {
  console.log('[ServiceWorker] Message received:', event.data);

  if (event.data && event.data.type === 'SKIP_WAITING') {
    console.log('[ServiceWorker] Skip waiting requested');
    self.skipWaiting();
  }
});

console.log('[ServiceWorker] Setup complete');