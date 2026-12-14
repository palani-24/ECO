import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { triggerMorningWasteNotification, subscribeDeviceToPushNotifications } from '../utils/morningWasteReminder';
import api from '../utils/api';
import { initOfflineAutoSync } from '../utils/offlineSync';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [realtimeData, setRealtimeData] = useState({
    latestPickup: null,
    driverLocation: null,
    lastPointsAwarded: null
  });

  const { user, updateUserPoints } = useAuth();
  const { addToast } = useToast();

  useEffect(() => {
    const cleanupOfflineSync = initOfflineAutoSync(api, addToast);
    return () => {
      if (typeof cleanupOfflineSync === 'function') cleanupOfflineSync();
    };
  }, [addToast]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token || !user) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
        setIsConnected(false);
      }
      return;
    }

    const getSocketUrl = () => {
      if (import.meta.env.VITE_SOCKET_URL) return import.meta.env.VITE_SOCKET_URL;
      if (import.meta.env.VITE_API_URL && import.meta.env.VITE_API_URL.startsWith('http')) {
        return import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '');
      }
      const hostname = window.location.hostname;
      if (hostname === 'localhost' || hostname === '127.0.0.1') {
        return 'http://localhost:5000';
      }
      // When connected via local network/mobile device (e.g. 192.168.1.5:5173)
      if (/^(\d{1,3}\.){3}\d{1,3}$/.test(hostname)) {
        return `http://${hostname}:5000`;
      }
      return '/';
    };

    const SOCKET_URL = getSocketUrl();

    const newSocket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 15,
      reconnectionDelay: 1000
    });

    newSocket.on('connect', () => {
      console.log('⚡ [Realtime Socket Connected]:', newSocket.id);
      setIsConnected(true);
    });

    newSocket.on('socket:ready', (data) => {
      console.log('⚡ [Socket Authenticated Channel Joined]:', data);
    });

    // Real-Time In-App Push Notifications
    newSocket.on('notification:new', (notif) => {
      console.log('🔔 [Realtime Notification Received]:', notif);
      if (addToast) {
        const toastType = notif.type === 'points_earned' ? 'reward' : 'success';
        addToast(notif.message, toastType, notif.title);
      }
    });

    // Real-Time 6:00 AM Morning Waste Alert Broadcast to all connected clients
    newSocket.on('morning-waste-reminder', (alert) => {
      console.log('🌅 [Realtime Morning 6:00 AM Waste Reminder Received via Socket]:', alert);
      triggerMorningWasteNotification({ isTest: alert?.isTest, addToast, triggerBackend: false });
    });

    // Automatically ensure device push subscription is synchronized
    subscribeDeviceToPushNotifications(user?._id);

    // Real-Time User Points Sync
    newSocket.on('points:updated', (data) => {
      console.log('💰 [Realtime Points Updated]:', data);
      if (data.points !== undefined && updateUserPoints) {
        updateUserPoints(data.points);
      }
      if (data.addedPoints) {
        setRealtimeData(prev => ({ ...prev, lastPointsAwarded: data.addedPoints }));
      }
    });

    // Real-Time Pickup Status Updates
    newSocket.on('pickup:updated', (pickup) => {
      console.log('📦 [Realtime Pickup Status Update]:', pickup);
      setRealtimeData(prev => ({ ...prev, latestPickup: pickup }));
    });

    newSocket.on('pickup:created', (pickup) => {
      console.log('✨ [Realtime Pickup Created]:', pickup);
      setRealtimeData(prev => ({ ...prev, latestPickup: pickup }));
    });

    newSocket.on('pickup:new', (pickup) => {
      console.log('🚨 [Realtime Task Broadcast for Driver/Admin]:', pickup);
      setRealtimeData(prev => ({ ...prev, latestPickup: pickup }));
      if (addToast && (user.role === 'driver' || user.role === 'admin')) {
        addToast(`New waste pickup request scheduled for ${pickup.wasteCategory}!`, 'info', 'New Task Available');
      }
    });

    // Real-Time Driver Live GPS Stream
    newSocket.on('driver:location_update', (loc) => {
      setRealtimeData(prev => ({ ...prev, driverLocation: loc }));
    });

    newSocket.on('disconnect', () => {
      console.log('🔌 [Realtime Socket Disconnected]');
      setIsConnected(false);
    });

    window.socket = newSocket;
    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
      window.socket = null;
    };
  }, [user?._id]);

  return (
    <SocketContext.Provider value={{ socket, isConnected, realtimeData }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
