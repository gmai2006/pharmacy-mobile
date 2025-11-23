import React, { useEffect } from 'react';
import NotificationContainer from './components/NotificationContainer';
import notificationService from './services/NotificationService';
import ProfileScreen from './pages/ProfileScreen';
import './App.css';
function App() {
  useEffect(() => {
    // Initialize notification service on app load
    const initNotifications = async () => {
      await notificationService.init();
      // await notificationService.requestPermission();
    };
    initNotifications();
  }, []);

  return (
    <div className="app">
      {/* Add notification container */}
      <NotificationContainer />
      
      {/* Your app content */}
      <ProfileScreen showNotification={notificationService.showNotification} />
    </div>
  );
}

export default App;