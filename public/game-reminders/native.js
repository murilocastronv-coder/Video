(function (w) {
  'use strict';
  const hours = [9, 11, 13, 15, 17, 19];
  const id = hour => 'murilo-game-reminder-v1-' + hour;
  const ids = new Set(hours.map(id));
  const names = {
    pt: ['Guardiões do Céu Quebrado', 'A Chama Desperta', 'Volte para jogar.'],
    en: ['Guardians of the Broken Sky', 'The Flame Awakens', 'Come back and play.'],
    fr: ['Gardiens du ciel brisé', 'La flamme s’éveille', 'Revenez jouer.'],
    es: ['Guardianes del Cielo Roto', 'La llama despierta', 'Vuelve a jugar.']
  };
  const apis = ['getAlarmPrecision', 'getScheduledNotifications', 'getNotificationPermission', 'cancelNotification', 'scheduleNotificationEx'];
  let busy = false;
  function bridge() {
    try {
      const b = w.WebToApk;
      return b && apis.every(k => typeof b[k] === 'function') ? b : null;
    } catch { return null; }
  }
  function precision(b) {
    try {
      const p = b.getAlarmPrecision();
      return p === 'exact' || p === 'inexact' ? p : null;
    } catch { return null; }
  }
  function list(b) {
    try {
      const all = JSON.parse(b.getScheduledNotifications());
      return Array.isArray(all) ? all.filter(x => x && ids.has(x.id)) : null;
    } catch { return null; }
  }
  function supported() {
    const b = bridge();
    return !!(b && precision(b) && list(b) !== null);
  }
  function matching(entry, hour) {
    if (!entry || entry.repeat !== 'daily' || entry.notificationsEnabled === false) return false;
    const at = new Date(Number(entry.trigger));
    return Number.isFinite(+at) && at.getHours() === hour && at.getMinutes() === 0;
  }
  function scheduled() { const b=bridge(); return !!(b&&list(b)?.length); }
  function enabled() {
    const b = bridge();
    if (!b || !supported()) return false;
    try {
      const rows = list(b);
      return b.getNotificationPermission() === 'granted' && rows !== null && hours.every(hour => matching(rows.find(row => row.id === id(hour)), hour));
    } catch { return false; }
  }
  function remove(b) {
    for (const key of ids) {
      try { b.cancelNotification(key); } catch { /* read back before reporting success */ }
    }
    const rows = list(b);
    return rows !== null && rows.length === 0;
  }
  const result = (ok, status, extra) => ({ ok, status, ...extra });
  async function enable(game, lang) {
    if (busy) return result(false, 'busy');
    const b = bridge();
    if (!b || !supported()) return result(false, 'unsupported');
    // Call only from the player’s dedicated opt-in control, after play.
    busy = true;
    try {
      let perm = b.getNotificationPermission();
      if (perm === 'default' && typeof w.Notification?.requestPermission === 'function') {
        await w.Notification.requestPermission();
        perm = b.getNotificationPermission();
      }
      if (perm !== 'granted') return result(false, 'denied');
      const p = precision(b);
      if (!p || list(b) === null) return result(false, 'unsupported');
      const locale = String(lang || 'pt').toLowerCase().split('-')[0];
      const copy = Object.hasOwn(names, locale) ? names[locale] : names.pt;
      const firstGame = game === 'idle' || game === 'flame' ? 1 : 0;
      const now = new Date();
      for (let i = 0; i < hours.length; i++) {
        const hour = hours[i];
        const at = new Date(now);
        at.setHours(hour, 0, 0, 0);
        if (at <= now) at.setDate(at.getDate() + 1);
        const title = copy[(firstGame + i) % 2];
        if (b.scheduleNotificationEx(id(hour), JSON.stringify({
          at: +at, repeat: 'daily', title, body: copy[2],
          channel: 'quiet', sound: 'silent', silent: true, openApp: false, alarm: false
        })) !== true) {
          return result(false, remove(b) ? 'unverified' : 'cleanup_failed');
        }
      }
      if (!enabled()) return result(false, remove(b) ? 'unverified' : 'cleanup_failed');
      return result(true, 'enabled', { precision: p });
    } catch {
      return result(false, remove(b) ? 'unverified' : 'cleanup_failed');
    } finally { busy = false; }
  }
  async function disable() {
    if (busy) return result(false, 'busy');
    const b = bridge();
    if (!b) return result(false, 'unsupported');
    return remove(b) ? result(true, 'disabled') : result(false, 'unverified');
  }
  w.MuriloNativeReminders = Object.freeze({ supported, scheduled, enabled, enable, disable });
})(window);
