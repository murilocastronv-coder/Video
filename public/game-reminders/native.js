(function (w) {
  'use strict';
  const hours = [9, 11, 13, 15, 17, 19];
  const id = hour => 'murilo-game-reminder-v1-' + hour;
  const ids = new Set(hours.map(id));
  const siteHours=[9,12,15,18];
  const siteId=hour=>'murilo-site-reminder-v1-'+hour;
  const siteIds=new Set(siteHours.map(siteId));
  const welcome={pt:'Volte para ver as novidades do Murilo Arts.',en:'Come back to see what’s new at Murilo Arts.',fr:'Revenez découvrir les nouveautés sur Murilo Arts.',es:'Vuelve a ver las novedades de Murilo Arts.'};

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
  function list(b,selected=ids) {
    try {
      const all = JSON.parse(b.getScheduledNotifications());
      return Array.isArray(all) ? all.filter(x => x && selected.has(x.id)) : null;
    } catch { return null; }
  }
  function supported() {
    const b = bridge();
    try { if (/^1\.0\.2(?:$|\s)/.test(String(b?.getAppVersion?.()||''))) return false; } catch {}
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
  function remove(b,selected=ids) {
    for (const key of selected) {
      try { b.cancelNotification(key); } catch { /* read back before reporting success */ }
    }
    const rows = list(b,selected);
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
      if (!enabled()||!remove(b,siteIds)) return result(false, remove(b) ? 'unverified' : 'cleanup_failed');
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

  function siteScheduled(){const b=bridge();return !!(b&&list(b,siteIds)?.length);}
  async function enableSite(lang){
    if(busy)return result(false,'busy');
    const b=bridge();
    if(!b||!supported())return result(false,'unsupported');
    if(scheduled())return result(true,'games_active');
    busy=true;
    try{
      let perm=b.getNotificationPermission();
      if(perm==='default'&&typeof w.Notification?.requestPermission==='function'){
        await w.Notification.requestPermission();perm=b.getNotificationPermission();
      }
      if(perm!=='granted')return result(false,'denied');
      if(!precision(b)||list(b,siteIds)===null)return result(false,'unsupported');
      const now=new Date(),localized=Object.hasOwn(welcome,lang)?welcome[lang]:welcome.pt;
      for(const hour of siteHours){
        const at=new Date(now);at.setHours(hour,0,0,0);
        if(at<=now)at.setDate(at.getDate()+1);
        if(b.scheduleNotificationEx(siteId(hour),JSON.stringify({at:+at,repeat:'daily',title:'Murilo Arts',body:localized,channel:'quiet',sound:'silent',silent:true,openApp:false,alarm:false}))!==true)
          return result(false,remove(b,siteIds)?'unverified':'cleanup_failed');
      }
      const rows=list(b,siteIds);
      if(!rows||!siteHours.every(hour=>matching(rows.find(row=>row.id===siteId(hour)),hour)))return result(false,remove(b,siteIds)?'unverified':'cleanup_failed');
      return result(true,'enabled',{precision:precision(b)});
    }catch{return result(false,remove(b,siteIds)?'unverified':'cleanup_failed');}
    finally{busy=false;}
  }
  async function disableSite(){const b=bridge();return b&&remove(b,siteIds)?result(true,'disabled'):result(false,'unverified');}
  function chromeLink(lang) {
    if(!w.WebToApk)return null;
    const label={pt:'Abrir no Chrome',en:'Open in Chrome',fr:'Ouvrir dans Chrome',es:'Abrir en Chrome'};
    const path=w.location.pathname;
    const safe=/^\/(?:[A-Za-z0-9-]+(?:\/[A-Za-z0-9-]+)*)?$/.test(path)&&path!=='/android'?path:'/';
    const a=w.document.createElement('a');
    a.className='murilo-chrome-link';
    a.href='intent://muriloarts.art'+safe+'#Intent;scheme=https;package=com.android.chrome;end';
    a.textContent=label[lang]||label.pt;a.hidden=true;
    return a;
  }
  w.MuriloNativeReminders = Object.freeze({ chromeLink, supported, scheduled, enabled, enable, disable, siteScheduled, enableSite, disableSite });
})(window);
