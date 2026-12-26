(() => {
  const SUPABASE_URL = "https://auxfgtovbtggtyozbkmx.supabase.co";
  const SUPABASE_KEY = "sb_publishable_lozeeLxNcKJuFbaRjW1X_w_GvEb_yKQ";
  const GUEST_KEY = "ash_tower_guest_id";
  const ROOM_KEY = "ash_tower_room_code";
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const getGuestId = () => {
    let id = localStorage.getItem(GUEST_KEY);
    if (!id) { id = crypto.randomUUID(); localStorage.setItem(GUEST_KEY, id); }
    return id;
  };
  async function boot() {
    for (let i = 0; i < 120 && (!window.supabase || !document.getElementById("make-room") || typeof start !== "function"); i++) await wait(250);
    if (!window.supabase || !document.getElementById("make-room")) return;
    await wait(300);
    const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
    });
    const guestId = getGuestId();
    let currentCode = localStorage.getItem(ROOM_KEY) || "";
    let roomState = null;
    let gameStarted = false;
    const $ = id => document.getElementById(id);
    const status = message => { if ($("room-status")) $("room-status").textContent = message; };
    const replace = (id, handler) => {
      const old = $(id);
      if (!old || !old.parentNode) return;
      const fresh = old.cloneNode(true);
      old.parentNode.replaceChild(fresh, old);
      fresh.addEventListener("click", handler);
    };
    const setRoomVisible = visible => { if ($("room-info")) $("room-info").hidden = !visible; };
    const launchGame = () => {
      if (gameStarted) return;
      gameStarted = true;
      if ($("room-ui")) $("room-ui").style.display = "none";
      try {
        if (typeof start === "function" && (typeof st === "undefined" || st === "title" || st === "dead")) start();
        else window.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      } catch (_) {
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      }
    };
    const render = state => {
      roomState = state;
      currentCode = state.room_code;
      localStorage.setItem(ROOM_KEY, currentCode);
      if ($("code-view")) $("code-view").textContent = currentCode;
      setRoomVisible(true);
      const members = $("members");
      if (members) {
        members.textContent = "";
        (state.players || []).forEach(player => {
          const line = document.createElement("div");
          line.textContent = (player.is_host ? "👑 " : "") + player.nickname;
          members.appendChild(line);
        });
      }
      const start = $("start-game");
      if (start) {
        start.disabled = !state.is_host || state.status === "playing";
        start.textContent = state.status === "playing" ? "게임 진행 중" : "게임 시작";
      }
      status(state.status === "playing" ? "게임이 시작되었습니다." : "방 대기 중 · " + (state.players || []).length + "/4명");
      if (state.status === "playing") launchGame();
    };
    const refresh = async () => {
      if (!currentCode) return;
      const { data, error } = await db.rpc("tower_guest_room_state", {
        p_code: currentCode, p_guest_id: guestId
      });
      if (error) {
        if (/참가자가 아닙니다|찾을 수 없습니다/.test(error.message)) {
          currentCode = "";
          localStorage.removeItem(ROOM_KEY);
          setRoomVisible(false);
        }
        return;
      }
      if (data) render(data);
    };
    replace("make-room", async () => {
      const nickname = ($("nick")?.value || "").trim();
      status("방을 만드는 중...");
      const { data, error } = await db.rpc("tower_guest_create_room", {
        p_guest_id: guestId, p_nickname: nickname
      });
      if (error) return status(error.message);
      currentCode = data?.[0]?.room_code || data?.room_code || "";
      if (!currentCode) return status("방 코드 응답을 받지 못했습니다.");
      await refresh();
    });
    replace("join-room", async () => {
      const nickname = ($("nick")?.value || "").trim();
      const code = ($("room-code")?.value || "").trim();
      status("방에 참가하는 중...");
      const { data, error } = await db.rpc("tower_guest_join_room", {
        p_code: code, p_guest_id: guestId, p_nickname: nickname
      });
      if (error) return status(error.message);
      currentCode = data?.[0]?.room_code || data?.room_code || code;
      await refresh();
    });
    replace("leave-room", async () => {
      const { error } = await db.rpc("tower_guest_leave_room", { p_guest_id: guestId });
      if (error) return status(error.message);
      currentCode = "";
      roomState = null;
      gameStarted = false;
      localStorage.removeItem(ROOM_KEY);
      setRoomVisible(false);
      status("방에서 나왔습니다.");
    });
    replace("start-game", async () => {
      if (!roomState?.is_host) return status("방장만 게임을 시작할 수 있습니다.");
      const { error } = await db.rpc("tower_guest_start_room", {
        p_room_id: roomState.room_id, p_guest_id: guestId
      });
      if (error) return status(error.message);
      await refresh();
      launchGame();
    });
    replace("copy-code", async () => {
      if (!currentCode) return;
      try {
        await navigator.clipboard.writeText(currentCode);
        status("방 코드를 복사했습니다.");
      } catch (_) { status("방 코드: " + currentCode); }
    });
    if (currentCode) await refresh();
    setInterval(refresh, 2200);
  }
  boot().catch(error => {
    const el = document.getElementById("room-status");
    if (el) el.textContent = "방 연결 오류: " + error.message;
  });
})();