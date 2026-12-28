/* Anima Play — atualização automática sem interromper quem está assistindo.
   - A cada 5 minutos compara o posts.json publicado com o último visto
     (raw.githubusercontent.com: sem API do GitHub, portanto sem o limite de 60 req/h).
   - Recarrega sozinho SOMENTE com a aba oculta e nenhum player ativo.
   - Se houver player ativo (iframe do player, vídeo ou áudio tocando), não recarrega:
     mostra um aviso discreto com o botão "Atualizar".
   - Nunca recarrega o editor (/admin) para não perder postagem em edição. */
(function () {
  if (location.pathname.indexOf('/admin/') !== -1) return;
  var KEY = 'animaplay_seen_posts_v1';
  var URL_POSTS = 'https://raw.githubusercontent.com/animaplays/animaplays.github.io/main/posts.json';
  var toast = null;
  var checking = false;

  function seen() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function store(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function hidden() { try { return document.visibilityState === 'hidden'; } catch (e) { return false; } }

  function hash(s) {
    var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return s.length + '-' + h.toString(16);
  }

  function playerActive() {
    try {
      var media = document.querySelectorAll('video, audio');
      for (var i = 0; i < media.length; i++) {
        if (!media[i].paused && !media[i].ended) return true;
      }
    } catch (e) {}
    try {
      var ifs = document.querySelectorAll('iframe');
      for (var j = 0; j < ifs.length; j++) {
        var f = ifs[j];
        var src = String(f.getAttribute('src') || '');
        if (!src || src === 'about:blank') continue;
        // Player do site (qualquer host) ou iframe de hospedagem de vídeo conhecida.
        if (f.closest && f.closest('.video-player, #vp')) return true;
        if (/(^|\/\/|\.)(voe\.sx|voe\.tv|voe\.link|streamtape\.com|filemoon\.org|playmogo\.com|krake\.fm|streamgore\.net|archive\.org|youtube\.com|youtu\.be|youtube-nocookie\.com)(\/|$)/i.test(src)) return true;
      }
    } catch (e) {}
    return false;
  }

  function showToast(version) {
    if (toast && document.body && document.body.contains(toast)) return;
    try {
      toast = document.createElement('div');
      toast.id = 'apUpdateToast';
      toast.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:2147483647;display:flex;align-items:center;gap:10px;max-width:calc(100vw - 28px);padding:10px 12px;border:1px solid #333;border-radius:10px;background:#181818;color:#fff;font:13px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.45)';
      var msg = document.createElement('span');
      msg.textContent = 'Nova versão disponível.';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = 'Atualizar';
      btn.style.cssText = 'border:none;border-radius:6px;padding:6px 12px;background:#e50914;color:#fff;font-weight:700;cursor:pointer;white-space:nowrap';
      btn.addEventListener('click', function () {
        if (version) store(version);
        location.reload();
      });
      var close = document.createElement('button');
      close.type = 'button';
      close.textContent = '✕';
      close.setAttribute('aria-label', 'Fechar aviso');
      close.style.cssText = 'border:none;background:none;color:#888;cursor:pointer;font-size:14px;line-height:1;padding:2px';
      close.addEventListener('click', function () {
        if (version) store(version);
        if (toast && toast.parentNode) toast.parentNode.removeChild(toast);
        toast = null;
      });
      toast.appendChild(msg);
      toast.appendChild(btn);
      toast.appendChild(close);
      (document.body || document.documentElement).appendChild(toast);
    } catch (e) {}
  }

  function applyUpdate(version) {
    // Nunca recarrega com player ativo: vídeos em iframe não pausam quando a aba fica oculta.
    if (playerActive()) { showToast(version); return; }
    if (hidden()) { store(version); location.reload(); return; }
    showToast(version);
  }

  function check() {
    if (checking) return;
    checking = true;
    fetch(URL_POSTS, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw 0;
      return r.text();
    }).then(function (text) {
      checking = false;
      if (!text || text.charAt(0) !== '[') return;
      var version = hash(text);
      var s = seen();
      if (!s) { store(version); return; }
      if (s === version) return;
      applyUpdate(version);
    }).catch(function () { checking = false; });
  }

  setTimeout(check, 8000);
  setInterval(check, 300000);
  document.addEventListener('visibilitychange', function () {
    if (hidden()) check();
  });
})();
