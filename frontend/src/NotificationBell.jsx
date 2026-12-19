import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getNotifications, markNotificationRead, markAllNotificationsRead,
} from './api';

const CHECK_EVERY_MS = 30000;

function timeAgo(value) {
  const seconds = Math.floor((Date.now() - new Date(value).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.floor(hours / 24)} d ago`;
}

function NotificationBell({ token, onOpen }) {
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const data = await getNotifications(token);
      setItems(data.items);
      setUnread(data.unread);
    } catch {
      // Ignore. We try again at the next check.
    }
  }, [token]);

  // Check now, then every 30 seconds while the page is visible
  useEffect(() => {
    load();
    const timer = setInterval(() => {
      if (!document.hidden) load();
    }, CHECK_EVERY_MS);
    function onVisible() {
      if (!document.hidden) load();
    }
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load]);

  // Close the list when clicking anywhere else
  useEffect(() => {
    function onClick(event) {
      if (boxRef.current && !boxRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  async function handleClick(notification) {
    setOpen(false);
    if (!notification.is_read) {
      setItems((list) =>
        list.map((n) => (n.id === notification.id ? { ...n, is_read: true } : n))
      );
      setUnread((count) => Math.max(0, count - 1));
      try {
        await markNotificationRead(token, notification.id);
      } catch {
        load();
      }
    }
    onOpen(notification);
  }

  async function handleReadAll() {
    setItems((list) => list.map((n) => ({ ...n, is_read: true })));
    setUnread(0);
    try {
      await markAllNotificationsRead(token);
    } catch {
      load();
    }
  }

  function toggle() {
    if (!open) load();
    setOpen(!open);
  }

  return (
    <div className="bell" ref={boxRef}>
      <button
        className="btn-light bell-btn"
        onClick={toggle}
        aria-label={`Notifications, ${unread} unread`}
      >
        🔔
        {unread > 0 && <span className="bell-badge">{unread > 99 ? '99+' : unread}</span>}
      </button>

      {open && (
        <div className="bell-menu">
          <div className="bell-head">
            <strong>Notifications</strong>
            {unread > 0 && (
              <button className="btn-link" onClick={handleReadAll}>
                Mark all as read
              </button>
            )}
          </div>

          {items.length === 0 && <p className="muted bell-empty">Nothing yet.</p>}

          {items.map((n) => (
            <button
              key={n.id}
              className={n.is_read ? 'bell-item' : 'bell-item unread'}
              onClick={() => handleClick(n)}
            >
              <span>{n.message}</span>
              <small>{timeAgo(n.created_at)}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default NotificationBell;