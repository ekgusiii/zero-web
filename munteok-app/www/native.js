// 아이폰 앱 안에서만 동작: 알림에서 바로 한 줄 적기
(() => {
  const C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  const LN = C.Plugins.LocalNotifications;
  const note = (id, at) => ({ id, title: '문턱', body: '뭐 생각났어? 길게 눌러 한 줄.', actionTypeId: 'MUNTEOK', schedule: { at } });

  LN.addListener('localNotificationActionPerformed', e => {
    const v = (e.inputValue || '').trim();
    if (!v) return;
    let i = S.list.findIndex(x => x.n === v);
    const t = i < 0 ? { n: v, done: [] } : S.list.splice(i, 1)[0];
    t.done.push({ t: v, d: new Date().toDateString() });
    S.list.unshift(t); cur = 0; save(); go('home');
  });

  // 앞으로 14일, 하루 한 번 10~21시 사이 아무 때나
  async function plan() {
    await LN.registerActionTypes({ types: [{ id: 'MUNTEOK', actions: [
      { id: 'write', title: '한 줄 쓰기', input: true, inputButtonTitle: '했어', inputPlaceholder: '지금 생각난 것 하나' }] }] });
    let p = await LN.checkPermissions();
    if (p.display !== 'granted') p = await LN.requestPermissions();
    if (p.display !== 'granted') return;
    await LN.cancel({ notifications: Array.from({ length: 14 }, (_, i) => ({ id: 100 + i })) });
    const list = [];
    for (let i = 0; i < 14; i++) {
      const at = new Date();
      at.setDate(at.getDate() + i);
      at.setHours(10 + Math.floor(Math.random() * 11), Math.floor(Math.random() * 60), 0, 0);
      if (at > new Date()) list.push(note(100 + i, at));
    }
    await LN.schedule({ notifications: list });
  }
  plan();

  const base = draw;
  draw = () => {
    base();
    if (view !== 'home') return;
    const b = document.createElement('button');
    b.className = 'ghost';
    b.textContent = '5초 뒤 알림 받아보기';
    b.onclick = () => { LN.schedule({ notifications: [note(1, new Date(Date.now() + 5000))] }); b.textContent = '홈 화면으로 나가서 기다려'; };
    app.appendChild(b);
  };
  draw();
})();
