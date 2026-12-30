// 아이폰 앱(Capacitor) 안에서만 쓰는 연결부. 웹에서는 아무 일도 하지 않는다.
(() => {
  const C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  const { SpeechRecognition: SR, LocalNotifications: LN } = C.Plugins;

  // 웹 음성인식과 같은 모양으로 맞춘다
  let current = null;
  let queue = Promise.resolve();
  class NativeRecognition {
    start() {
      const prev = current;
      current = this;
      this.done = false;
      queue = queue.then(async () => {
        if (prev) prev.done = true;
        let perm = await SR.checkPermissions();
        if (perm.speechRecognition !== 'granted') perm = await SR.requestPermissions();
        if (perm.speechRecognition !== 'granted') return this.fail('not-allowed');
        await SR.removeAllListeners();
        await SR.addListener('partialResults', d => {
          const text = d.matches && d.matches[0];
          if (current !== this || this.done || !text) return;
          this.onresult && this.onresult({ results: [[{ transcript: text }]] });
        });
        await SR.addListener('listeningState', d => {
          if (d.status === 'stopped') this.finish(400);   // 마지막 말이 도착할 시간
        });
        if (current !== this || this.done) return;
        await SR.start({ language: this.lang, partialResults: true });
        this.onstart && this.onstart();
      }).catch(() => this.fail('unknown'));
    }
    finish(wait) {
      clearTimeout(this.timer);
      this.timer = setTimeout(() => {
        if (current !== this || this.done) return;
        this.done = true;
        this.onend && this.onend();
      }, wait);
    }
    fail(error) {
      if (current !== this || this.done) return;
      this.onerror && this.onerror({ error });
      this.finish(0);
    }
    stop() {
      SR.stop().catch(() => {});
      this.finish(900);
    }
    abort() {
      this.done = true;
      clearTimeout(this.timer);
      SR.stop().catch(() => {});
    }
  }
  window.SpeechRecognition = NativeRecognition;

  // 알림은 서버 없이 기기에 직접 예약한다
  const ID = 1;
  window.ZeroNative = {
    async progress(note) {
      await LN.removeAllDeliveredNotifications();
      if (note) await LN.schedule({ notifications: [{ id: 2, title: note.title, body: note.body }] });
    },
    async permit() {
      let p = await LN.checkPermissions();
      if (p.display !== 'granted') p = await LN.requestPermissions();
      return p.display === 'granted';
    },
    async schedule(job) {
      await LN.cancel({ notifications: [{ id: ID }] });
      if (job && job.at > Date.now() + 1000) {
        await LN.schedule({ notifications: [{ id: ID, title: job.title, body: job.body, schedule: { at: new Date(job.at) } }] });
      }
    },
  };
})();
