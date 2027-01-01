(() => {
  const C = window.Capacitor;
  if (!C || !C.Plugins || !C.Plugins.LocalNotifications) return;
  const LN = C.Plugins.LocalNotifications;

  const note = (id, g, at) => ({
    id, title: g.name, body: line(g),
    actionTypeId: 'STAMP', extra: { goal: g.id }, schedule: { at }
  });

  async function allowed() {
    let p = await LN.checkPermissions();
    if (p.display !== 'granted') p = await LN.requestPermissions();
    return p.display === 'granted';
  }

  // iOS keeps at most 64 pending notifications, so share them between goals
  async function plan() {
    const old = await LN.getPending();
    if (old.notifications.length) await LN.cancel({ notifications: old.notifications.map(n => ({ id: n.id })) });
    // no foreground option: the button records without showing the app
    await LN.registerActionTypes({ types: [{ id: 'STAMP', actions: [{ id: 'done', title: '했어 ✓' }] }] });
    const goals = S.list.filter(g => !grown(g)).slice(0, 20);
    if (!goals.length || !(await allowed())) return;
    const days = Math.min(14, Math.floor(60 / goals.length));
    const out = [];
    const now = new Date();
    goals.forEach((g, gi) => {
      const [h, m] = g.time.split(':').map(Number);
      for (let d = 0, n = 0; n < days; d++) {
        const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, h, m);
        if (at <= now) continue;
        out.push(note(100 + gi * 20 + n, g, at));
        n++;
      }
    });
    await LN.schedule({ notifications: out });
  }

  let queue = Promise.resolve();
  const replan = () => { queue = queue.then(plan).catch(console.error); };
  window.onSaved = replan;

  LN.addListener('localNotificationActionPerformed', e => {
    const id = e.notification && e.notification.extra && e.notification.extra.goal;
    if (!id) return;
    if (e.actionId === 'done') stamp(id);
    else if (e.actionId === 'tap') tapped(id);
  });

  // redraw and reschedule when the app comes back (new day, new step)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (view === 'stamp') view = 'home';
    if (view === 'home') draw();
    replan();
  });

  const drawBase = draw;
  draw = () => {
    drawBase();
    const first = S.list.find(g => !grown(g));
    if (view !== 'home' || !first) return;
    const b = document.createElement('button');
    b.className = 'link';
    b.style.textAlign = 'center';
    b.textContent = '5초 뒤 알림 받아보기';
    b.onclick = async () => {
      if (!(await allowed())) { b.textContent = '설정에서 알림을 켜줘'; return; }
      await LN.schedule({ notifications: [note(1, first, new Date(Date.now() + 5000))] });
      b.textContent = '홈 화면으로 나가서 기다려';
    };
    app.appendChild(b);
  };

  draw();
  replan();
})();
