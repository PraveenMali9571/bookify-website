'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, BellOff, CheckCheck, X } from 'lucide-react';
import { io, Socket } from 'socket.io-client';
import {
  adminGetNotifications,
  adminGetUnreadNotificationCount,
  adminMarkAllNotificationsRead,
  adminMarkNotificationRead,
} from '@/lib/api';

interface AdminNotificationItem {
  _id: string;
  type: string;
  title: string;
  message: string;
  relatedEntity: 'Customer' | 'Booking';
  relatedId: string;
  isRead: boolean;
  createdAt?: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
const SOCKET_ORIGIN = API_BASE_URL.replace(/\/api\/v1\/?$/, '');
const BROWSER_NOTIF_PREF_KEY = 'bookify_admin_browser_notif';

export function AdminNotificationCenter({ token }: { token: string }) {
  const router = useRouter();
  const [notifications, setNotifications] = useState<AdminNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isOpen, setIsOpen] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [popupNotification, setPopupNotification] = useState<AdminNotificationItem | null>(null);
  const [browserNotifEnabled, setBrowserNotifEnabled] = useState<boolean>(false);
  const [permissionState, setPermissionState] = useState<NotificationPermission>('default');

  const socketRef = useRef<Socket | null>(null);
  const seenNotificationIdsRef = useRef<Set<string>>(new Set());
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const getRouteForNotification = (item: Pick<AdminNotificationItem, 'relatedEntity'>) => {
    return item.relatedEntity === 'Customer' ? '/admin/customers' : '/admin/bookings';
  };

  const fetchInitialNotifications = useCallback(async () => {
    if (!token) return;
    try {
      const [listRes, countRes] = await Promise.all([
        adminGetNotifications(token),
        adminGetUnreadNotificationCount(token),
      ]);
      const items: AdminNotificationItem[] = Array.isArray(listRes?.data) ? listRes.data : [];
      items.forEach((n) => seenNotificationIdsRef.current.add(n._id));
      setNotifications(items);
      const count =
        typeof countRes?.data?.unreadCount === 'number'
          ? countRes.data.unreadCount
          : items.filter((n) => !n.isRead).length;
      setUnreadCount(count);
    } catch {
      // Initial fetch failure does not break admin layout; reconnect will retry
    }
  }, [token]);

  // Initialize browser notification state
  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    setPermissionState(Notification.permission);
    const savedPref = localStorage.getItem(BROWSER_NOTIF_PREF_KEY);
    setBrowserNotifEnabled(savedPref === 'true' && Notification.permission === 'granted');
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Single authenticated Socket.IO connection per Admin session (no polling)
  useEffect(() => {
    if (!token) return;

    fetchInitialNotifications();

    const socket = io(SOCKET_ORIGIN, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 2000,
      reconnectionDelayMax: 15000,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setSocketConnected(true);
      // Sync persisted unread state on initial connect & reconnect
      fetchInitialNotifications();
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
    });

    socket.on('admin:notification', (incoming: AdminNotificationItem) => {
      if (!incoming?._id || seenNotificationIdsRef.current.has(incoming._id)) {
        return;
      }
      seenNotificationIdsRef.current.add(incoming._id);

      setNotifications((prev) => [incoming, ...prev].slice(0, 30));
      if (!incoming.isRead) {
        setUnreadCount((c) => c + 1);
      }
      setPopupNotification(incoming);

      // Browser native notification if supported, enabled, and granted
      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted' &&
        localStorage.getItem(BROWSER_NOTIF_PREF_KEY) === 'true'
      ) {
        try {
          const nativeNotif = new Notification(incoming.title, {
            body: incoming.message,
            tag: incoming._id,
          });
          nativeNotif.onclick = () => {
            window.focus();
            router.push(getRouteForNotification(incoming));
            nativeNotif.close();
          };
        } catch {
          // Ignore browser notification errors silently
        }
      }
    });

    socket.on('admin:customer_updated', (payload: any) => {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('bookify:admin-customer-updated', { detail: payload }));
      }
    });

    socket.on('admin:booking_updated', (payload: any) => {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('bookify:admin-booking-updated', { detail: payload }));
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setSocketConnected(false);
    };
  }, [token, fetchInitialNotifications, router]);

  // Auto-dismiss in-app popup after 6 seconds
  useEffect(() => {
    if (!popupNotification) return;
    const timer = setTimeout(() => setPopupNotification(null), 6000);
    return () => clearTimeout(timer);
  }, [popupNotification]);

  const handleToggleBrowserNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;

    if (browserNotifEnabled) {
      localStorage.setItem(BROWSER_NOTIF_PREF_KEY, 'false');
      setBrowserNotifEnabled(false);
      return;
    }

    if (Notification.permission === 'granted') {
      localStorage.setItem(BROWSER_NOTIF_PREF_KEY, 'true');
      setBrowserNotifEnabled(true);
      setPermissionState('granted');
      return;
    }

    if (Notification.permission === 'default') {
      const result = await Notification.requestPermission();
      setPermissionState(result);
      if (result === 'granted') {
        localStorage.setItem(BROWSER_NOTIF_PREF_KEY, 'true');
        setBrowserNotifEnabled(true);
      }
    }
  };

  const handleNotificationClick = async (item: AdminNotificationItem) => {
    if (!item.isRead) {
      try {
        await adminMarkNotificationRead(token, item._id);
        setNotifications((prev) =>
          prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // Navigate even if mark-read fails
      }
    }
    setIsOpen(false);
    setPopupNotification(null);
    router.push(getRouteForNotification(item));
  };

  const handleMarkAllRead = async () => {
    try {
      await adminMarkAllNotificationsRead(token);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // Ignore transient errors
    }
  };

  const supportsBrowserNotif = typeof window !== 'undefined' && 'Notification' in window;

  return (
    <>
      <div className="relative" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          aria-label="Admin Notifications"
          className="relative p-2 rounded-full bg-white/10 hover:bg-white/20 text-bookify-cream transition-colors"
        >
          <Bell className="h-4 w-4" />
          <span
            title={socketConnected ? 'Real-time connected' : 'Reconnecting'}
            className={`absolute bottom-1 right-1 h-2 w-2 rounded-full ${
              socketConnected ? 'bg-emerald-400' : 'bg-amber-400'
            }`}
          />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>

        {isOpen && (
          <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white text-stone-800 shadow-2xl border border-amber-200 z-50 overflow-hidden">
            <div className="px-4 py-3 bg-bookify-cream-light border-b border-amber-200 flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold text-bookify-maroon uppercase tracking-wider">
                  Notifications ({unreadCount} unread)
                </p>
                <p className="text-[10px] text-stone-500">
                  {socketConnected ? 'Live Socket.IO connected' : 'Connecting...'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {supportsBrowserNotif && (
                  <button
                    type="button"
                    onClick={handleToggleBrowserNotifications}
                    disabled={permissionState === 'denied'}
                    title={
                      permissionState === 'denied'
                        ? 'Browser notifications blocked in browser settings'
                        : browserNotifEnabled
                        ? 'Disable desktop alerts'
                        : 'Enable desktop alerts'
                    }
                    className={`p-1.5 rounded-lg text-[10px] font-semibold border transition-colors ${
                      browserNotifEnabled
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : 'bg-white border-amber-200 text-stone-600 hover:bg-amber-50'
                    } disabled:opacity-50`}
                  >
                    {browserNotifEnabled ? (
                      <Bell className="h-3.5 w-3.5" />
                    ) : (
                      <BellOff className="h-3.5 w-3.5" />
                    )}
                  </button>
                )}
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-bookify-maroon text-white text-[10px] font-bold hover:bg-bookify-maroon/90"
                  >
                    <CheckCheck className="h-3 w-3" />
                    <span>Mark all</span>
                  </button>
                )}
              </div>
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-amber-100">
              {notifications.length === 0 ? (
                <div className="p-6 text-center text-xs text-stone-500">
                  No notifications yet.
                </div>
              ) : (
                notifications.map((item) => (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => handleNotificationClick(item)}
                    className={`w-full text-left px-4 py-3 hover:bg-amber-50/70 transition-colors ${
                      !item.isRead ? 'bg-amber-50/40' : 'bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-bold text-bookify-maroon">{item.title}</p>
                      {!item.isRead && (
                        <span className="mt-1 h-2 w-2 rounded-full bg-bookify-maroon shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-stone-600 mt-0.5 line-clamp-2">{item.message}</p>
                    <p className="text-[10px] text-stone-400 mt-1">
                      {item.createdAt ? new Date(item.createdAt).toLocaleString('en-IN') : 'Just now'}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* In-App Live Notification Popup */}
      {popupNotification && (
        <div className="fixed top-16 right-4 z-50 max-w-sm w-full rounded-2xl bg-white border-2 border-bookify-gold shadow-2xl p-4 text-stone-800 animate-in fade-in slide-in-from-top-2">
          <div className="flex items-start justify-between gap-2">
            <button
              type="button"
              onClick={() => handleNotificationClick(popupNotification)}
              className="text-left flex-1"
            >
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-bookify-gold">
                New Admin Alert
              </p>
              <p className="text-xs font-bold text-bookify-maroon mt-0.5">
                {popupNotification.title}
              </p>
              <p className="text-xs text-stone-600 mt-1">{popupNotification.message}</p>
            </button>
            <button
              type="button"
              onClick={() => setPopupNotification(null)}
              aria-label="Dismiss notification"
              className="p-1 text-stone-400 hover:text-stone-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
