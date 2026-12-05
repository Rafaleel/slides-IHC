// Opt-in real-time presenter sync for remote group talks (GitHub Pages friendly).
// Makes ZERO network requests unless `?sala=<room>` is present in the URL or key `S` is pressed.

const sanitize = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32);
const randomCode = (len) => {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
};

export function createSyncController({ getState, applyRemote, isPrivate = () => false, toast }) {
  const pill = document.getElementById('sync-pill');
  const clientId = `${Date.now().toString(36)}-${randomCode(5)}`;
  let es = null;
  let room = '';
  let pin = '';
  let topic = '';
  let applyingRemote = false;
  let lastSentKey = '';
  let lastSentAt = 0;
  let roomPos = null; // last position shared with the room, either direction
  let live = {};

  const isActive = () => Boolean(topic);

  function buildShareUrl() {
    const u = new URL(location.href);
    u.searchParams.set('sala', room);
    if (pin) u.searchParams.set('pin', pin);
    return u.toString();
  }

  function updatePill(state, label) {
    if (!pill) return;
    if (!topic) {
      pill.hidden = true;
      pill.className = '';
      pill.textContent = '';
      return;
    }
    pill.hidden = false;
    pill.className = state === 'live' ? 'is-live' : state === 'err' ? 'is-err' : '';
    live = { state, label };
    paintPill();
    pill.title = 'Clique para copiar o link da sala sincronizada (S desconecta)';
  }

  // a connection error stays readable even while this screen browses alone
  function paintPill() {
    if (pill && topic) pill.textContent = isPrivate() && live.state !== 'err' ? `Sala ${room} · só nesta tela` : live.label;
  }

  async function publish(payload) {
    if (!topic) return;
    try {
      await fetch(`https://ntfy.sh/${topic}`, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        body: JSON.stringify({ ...payload, from: clientId, pin, ts: Date.now() }),
      });
    } catch {
      updatePill('err', `Sala ${room} · sem rede`);
    }
  }

  function handleMessage(raw) {
    let outer;
    try {
      outer = JSON.parse(raw);
    } catch {
      return;
    }
    if (outer?.event !== 'message' || !outer.message) return;
    let msg;
    try {
      msg = JSON.parse(outer.message);
    } catch {
      return;
    }
    if (!msg || msg.from === clientId) return;
    if (pin && msg.pin !== pin) return;

    if (msg.type === 'hello') {
      const { cur, step } = getState();
      const pos = isPrivate() ? roomPos : { slide: cur, step };
      if (pos) publish({ type: 'state', ...pos });
      return;
    }

    if ((msg.type === 'go' || msg.type === 'state') && Number.isInteger(msg.slide)) {
      roomPos = { slide: msg.slide, step: Number.isInteger(msg.step) ? msg.step : 0 };
      if (!isPrivate()) follow();
    }
  }

  function follow() {
    const { cur, step } = getState();
    if (!roomPos || (roomPos.slide === cur && roomPos.step === step)) return;
    applyingRemote = true;
    try {
      applyRemote(roomPos.slide, roomPos.step);
    } finally {
      applyingRemote = false;
    }
  }

  /** Call after T or J opens or closes: while open this screen browses alone, on close it rejoins. */
  function privacyChanged() {
    if (!topic) return;
    if (!isPrivate()) follow();
    else if (!roomPos) {
      const { cur, step } = getState();
      roomPos = { slide: cur, step };
    }
    paintPill();
  }

  function connect(nextRoom, nextPin = '', announce = false) {
    disconnect(false);
    const cleanRoom = sanitize(nextRoom);
    if (!cleanRoom) return false;
    room = cleanRoom;
    pin = sanitize(nextPin);
    topic = `ihc-deck-${room}`;
    updatePill('wait', `Sala ${room} · conectando…`);

    try {
      es = new EventSource(`https://ntfy.sh/${topic}/sse`);
      es.addEventListener('open', () => {
        updatePill('live', `Sala ${room} · sincronizada`);
        publish({ type: 'hello' });
      });
      es.addEventListener('message', (e) => handleMessage(e.data));
      es.addEventListener('error', () => {
        if (topic) updatePill('err', `Sala ${room} · reconectando…`);
      });
    } catch {
      updatePill('err', `Sala ${room} · indisponível`);
      return false;
    }

    if (announce) {
      const shareUrl = buildShareUrl();
      try {
        history.replaceState(null, '', shareUrl);
      } catch {
        // file:// URLs cannot always rewrite history across origins; ignore gracefully.
      }
      navigator.clipboard?.writeText(shareUrl).then(
        () => toast(`Sala ${room} ativa — link copiado!`),
        () => toast(`Sala ${room} ativa (PIN ${pin})`)
      );
    }
    return true;
  }

  function disconnect(announce = true) {
    if (es) {
      es.close();
      es = null;
    }
    const wasActive = Boolean(topic);
    room = '';
    pin = '';
    topic = '';
    roomPos = null;
    updatePill('', '');
    if (wasActive && announce) {
      try {
        const u = new URL(location.href);
        u.searchParams.delete('sala');
        u.searchParams.delete('pin');
        history.replaceState(null, '', u.toString());
      } catch {
        // ignore on restricted origins
      }
      toast('Sincronização desligada');
    }
  }

  function toggle() {
    if (isActive()) {
      disconnect(true);
      return false;
    }
    const newRoom = `ihc-${randomCode(4)}`;
    const newPin = String(Math.floor(1000 + Math.random() * 9000));
    const ok = connect(newRoom, newPin, true);
    privacyChanged(); // S with J open: newcomers still need the room position
    return ok;
  }

  function broadcast(slide, step) {
    if (!topic || applyingRemote || isPrivate()) return;
    roomPos = { slide, step };
    const key = `${slide}:${step}`;
    const now = Date.now();
    if (key === lastSentKey && now - lastSentAt < 250) return;
    lastSentKey = key;
    lastSentAt = now;
    publish({ type: 'go', slide, step });
  }

  pill?.addEventListener('click', () => {
    if (!topic) return;
    const url = buildShareUrl();
    navigator.clipboard?.writeText(url).then(
      () => toast('Link da sala copiado!'),
      () => toast(`Sala: ${room}${pin ? ` · PIN: ${pin}` : ''}`)
    );
  });

  // Auto-connect ONLY when `?sala=...` is explicitly provided in the URL.
  const params = new URLSearchParams(location.search);
  const initialRoom = params.get('sala');
  if (initialRoom) {
    connect(initialRoom, params.get('pin') || '', false);
  }

  return {
    isActive,
    toggle,
    disconnect,
    broadcast,
    privacyChanged,
  };
}
