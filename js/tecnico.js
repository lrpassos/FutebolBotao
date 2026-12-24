/* Técnico: cadastro só com o nome, avatar desenhado, sala de troféus e estatísticas. Tudo salvo neste aparelho. */
window.FB = window.FB || {};
FB.Tec = (function () {
  var KEY = 'fb-tecnicos', $ = function (id) { return document.getElementById(id); };
  var TORNEIOS = ['fb-liga', 'fb-copa', 'fb-liberta', 'fb-mundial', 'fb-vagas'];   // progresso separado por técnico
  var DIFFS = [['facil', 'Fácil', 'Bronze'], ['medio', 'Médio', 'Prata'], ['dificil', 'Difícil', 'Ouro'], ['super', 'Muito difícil', 'Diamante']];
  var COMPS = [['liga', 'Brasileirão'], ['copa', 'Copa do Brasil'], ['liberta', 'Libertadores'], ['mundial', 'Mundial de Clubes']];
  var novoTrofeu = null, filtro = 'todas';

  /* ---------- dados ---------- */
  // {ativo: id ou '', perfis: {id: {nome, avatar, trofeus: [], times: {}}}}; '' = visitante
  var db = { ativo: '', perfis: {} };
  try {
    var lido = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (lido && lido.perfis) db = lido;
  } catch (e) { }
  function vazio() { return { nome: '', avatar: 'bone', trofeus: [], times: {} }; }
  function perfil() { return db.perfis[db.ativo] || (db.perfis[db.ativo] = vazio()); }
  function salvar() { try { localStorage.setItem(KEY, JSON.stringify(db)); return true; } catch (e) { return false; } }
  function atual() { return db.ativo ? perfil() : null; }
  function sufixo() { return db.ativo ? ':' + db.ativo : ''; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function nivel(d) { for (var i = 0; i < DIFFS.length; i++) if (DIFFS[i][0] === d) return i; return 1; }
  function time(key) { var p = key.split(':'); return FB.teamById(p[0], Number(p[1])); }

  function achar(nome) {   // técnico deste aparelho com o mesmo nome
    var n = nome.toLowerCase();
    return Object.keys(db.perfis).filter(function (k) { return k && db.perfis[k].nome.toLowerCase() === n; })[0] || '';
  }
  // id vazio = técnico novo; no cadastro novo, o que foi feito como visitante passa para ele
  function gravar(id, nome, avatar) {
    var novo = !id, antes = JSON.stringify(db);
    if (novo) {
      id = 't' + Date.now();
      db.perfis[id] = db.perfis[''] || vazio();
      delete db.perfis[''];
    }
    db.ativo = id;
    db.perfis[id].nome = nome; db.perfis[id].avatar = avatar;
    if (!salvar()) { db = JSON.parse(antes); return false; }
    if (FB.App) FB.App.guardarDados();
    if (novo) TORNEIOS.forEach(function (k) {
      try {
        var v = localStorage.getItem(k);
        if (v !== null) { localStorage.setItem(k + ':' + id, v); localStorage.removeItem(k); }
      } catch (e) { }
    });
    return true;
  }

  /* ---------- levar o técnico para outro aparelho (código de texto) ---------- */
  var MARCA = 'BOTAO1:', EXTRAS = TORNEIOS;
  function exportar(id) {
    var torneios = {};
    EXTRAS.forEach(function (k) { try { var v = localStorage.getItem(k + ':' + id); if (v) torneios[k] = JSON.parse(v); } catch (e) { } });
    var tatica = null; try { tatica = JSON.parse(localStorage.getItem('fb-tatica') || 'null'); } catch (e) { }
    var b = new TextEncoder().encode(JSON.stringify({ perfil: db.perfis[id], torneios: torneios, tatica: tatica })), s = '';
    for (var i = 0; i < b.length; i += 4096) s += String.fromCharCode.apply(null, b.subarray(i, i + 4096));
    return MARCA + btoa(s) + '.';   // o ponto final mostra se o código veio inteiro
  }
  // devolve {perfil, torneios, tatica} conferido, ou null se o código não serve
  function lerCodigo(txt) {
    try {
      var m = /BOTAO1:([A-Za-z0-9+\/=]+)\./.exec(txt.replace(/\s+/g, '')); if (!m) return null;
      var bin = atob(m[1]), b = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
      var o = JSON.parse(new TextDecoder().decode(b)), p = o.perfil, TIME = /^(brasil|outros|europa|america|mundo):\d{1,2}$/;
      // o código pode vir de outra pessoa: nada que vire HTML passa, a não ser o nome (que é tratado ao mostrar)
      var limpo = function (v) {
        if (typeof v === 'string') return !/[<>"&]/.test(v);
        if (v && typeof v === 'object') return Object.keys(v).every(function (k) { return limpo(k) && limpo(v[k]); });
        return true;
      };
      if (!p || typeof p.nome !== 'string' || !p.nome.trim() || !Array.isArray(p.trofeus) || !p.times || typeof p.times !== 'object') return null;
      if (!limpo(p.trofeus) || !limpo(p.times) || !limpo(o.torneios) || !limpo(o.tatica)) return null;
      if (!p.trofeus.every(function (t) { return t && COMPS.some(function (c) { return c[0] === t.comp; }) && DIFFS.some(function (d) { return d[0] === t.diff; }) && TIME.test(t.time) && typeof t.nome === 'string' && typeof t.data === 'string'; })) return null;
      var CAMPOS = Object.keys(zero()).filter(function (k) { return k !== 'goleada'; });
      if (!Object.keys(p.times).every(function (k) {
        var t = p.times[k];
        return TIME.test(k) && t && Object.keys(t).every(function (d) { return t[d] && CAMPOS.every(function (c) { return typeof t[d][c] === 'number'; }); });
      })) return null;
      return { perfil: { nome: p.nome.trim().slice(0, 18), avatar: AV[p.avatar] ? p.avatar : 'bone', trofeus: p.trofeus, times: p.times }, torneios: o.torneios || {}, tatica: o.tatica };
    } catch (e) { return null; }
  }
  // técnico com o mesmo nome é substituído; senão entra como mais um
  function importar(o) {
    var antes = JSON.stringify(db), id = achar(o.perfil.nome) || 't' + Date.now(), velho = {};
    db.perfis[id] = o.perfil; db.ativo = id;
    try {
      EXTRAS.forEach(function (k) {
        velho[k] = localStorage.getItem(k + ':' + id);
        if (o.torneios[k]) localStorage.setItem(k + ':' + id, JSON.stringify(o.torneios[k])); else localStorage.removeItem(k + ':' + id);
      });
      localStorage.setItem(KEY, JSON.stringify(db));
    } catch (e) {   // não coube: volta tudo como estava
      db = JSON.parse(antes);
      EXTRAS.forEach(function (k) { try { if (velho[k]) localStorage.setItem(k + ':' + id, velho[k]); else localStorage.removeItem(k + ':' + id); } catch (x) { } });
      return false;
    }
    if (o.tatica) FB.Tatica.receber(o.tatica);
    if (FB.App) FB.App.guardarDados();
    return true;
  }
  function caixa(html) {
    var d = document.createElement('div'); d.className = 'modal'; d.id = 'levar';
    d.innerHTML = '<div class="card">' + html + '<button class="ghost wide" type="button" id="lvFechar">Fechar</button></div>';
    document.body.appendChild(d);
    d.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Escape') d.remove(); });
    $('lvFechar').onclick = function () { d.remove(); };
    return d;
  }
  function telaLevar(id) {
    caixa('<h2>Levar para outro aparelho</h2><p class="cd-txt">Copie o código e mande para você mesmo (WhatsApp, e-mail ou bloco de notas). No outro aparelho, abra o cadastro do técnico e toque em <b>Trazer de outro aparelho</b>.</p>' +
      '<textarea id="lvCod" readonly rows="4" aria-label="Código do técnico"></textarea><button class="big" type="button" id="lvCopiar">Copiar código</button><p class="cd-nota" id="lvMsg" role="status">Leva técnico, troféus, estatísticas, torneios e a tática personalizada. É uma cópia: o que você jogar depois não passa sozinho.</p>');
    var c = $('lvCod'); c.value = exportar(id);
    $('lvCopiar').onclick = function () {
      var certo = function () { $('lvMsg').textContent = 'Código copiado! Agora cole no outro aparelho.'; };
      var manual = function () {
        c.focus(); c.select(); c.setSelectionRange(0, c.value.length);
        var foi = false; try { foi = document.execCommand('copy'); } catch (e) { }
        if (foi) certo(); else $('lvMsg').textContent = 'O navegador não deixou copiar sozinho. O código está selecionado: segure nele e toque em Copiar.';
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(c.value).then(certo, manual); else manual();
    };
  }
  function telaTrazer() {
    var d = caixa('<h2>Trazer de outro aparelho</h2><p class="cd-txt">Cole aqui o código copiado em <b>Levar para outro aparelho</b>.</p>' +
      '<textarea id="lvCod" rows="4" autocomplete="off" aria-label="Código do técnico"></textarea><p class="cd-erro" id="lvErro" role="alert"></p><button class="big" type="button" id="lvOk">Trazer técnico</button>');
    var c = $('lvCod'), confirmado = '';
    c.oninput = function () { confirmado = ''; $('lvOk').textContent = 'Trazer técnico'; $('lvErro').textContent = ''; };
    $('lvOk').onclick = function () {
      var o = lerCodigo(c.value);
      if (!o) { $('lvErro').textContent = 'Este código não serve ou veio cortado. Copie de novo, inteiro, do começo (BOTAO1) até o ponto final.'; return; }
      var ja = achar(o.perfil.nome);
      if (ja && confirmado !== c.value) {
        confirmado = c.value; $('lvOk').textContent = 'Substituir';
        $('lvErro').textContent = 'Já existe ' + db.perfis[ja].nome + ' neste aparelho, com ' + db.perfis[ja].trofeus.length + ' troféu(s). O código tem ' + o.perfil.trofeus.length + '. Toque em Substituir para trocar pelo que veio no código.';
        return;
      }
      if (!importar(o)) { $('lvErro').textContent = 'Este navegador não deixou salvar. Nada foi alterado.'; return; }
      d.remove(); FB.Menu.show();
    };
    c.focus();
  }

  /* ---------- estatísticas e troféus ---------- */
  function zero() { return { J: 0, V: 0, E: 0, D: 0, GP: 0, GC: 0, chutes: 0, defesas: 0, faltas: 0, seq: 0, melhor: 0, goleada: null }; }
  // r: {time, adversario, gp, gc, win (0 vitória, 1 derrota, -1 empate), diff, st}
  function registrar(r) {
    var t = perfil().times[r.time] || (perfil().times[r.time] = {});
    ['todas', r.diff].forEach(function (k) {
      var s = t[k] || (t[k] = zero());
      s.J++; s.GP += r.gp; s.GC += r.gc;
      s.chutes += r.st.chutes; s.defesas += r.st.defesas; s.faltas += r.st.faltas;
      if (r.win === 0) { s.V++; s.seq++; s.melhor = Math.max(s.melhor, s.seq); } else { s.seq = 0; if (r.win === 1) s.D++; else s.E++; }
      var g = s.goleada, sd = r.gp - r.gc;
      if (sd > 0 && (!g || sd > g.gp - g.gc || (sd === g.gp - g.gc && r.gp > g.gp))) s.goleada = { gp: r.gp, gc: r.gc, adv: r.adversario };
    });
    salvar();
  }
  function premiar(t) {
    t.data = new Date().toLocaleDateString('pt-BR');
    perfil().trofeus.push(t);
    novoTrofeu = t;
    salvar();
  }
  // dificuldade que vale para o troféu: a mais fácil usada no torneio
  function menorDiff(a, b) { return !a ? b : nivel(b) < nivel(a) ? b : a; }

  /* ---------- avatares (desenhos originais) ---------- */
  var L = ' stroke="#1b1b22" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
  function olhos(y, dx) { return '<circle cx="' + (50 - dx) + '" cy="' + y + '" r="3" fill="#1b1b22"/><circle cx="' + (50 + dx) + '" cy="' + y + '" r="3" fill="#1b1b22"/>'; }
  function cabeca(pele) { return '<circle cx="28" cy="48" r="5" fill="' + pele + '"' + L + '/><circle cx="72" cy="48" r="5" fill="' + pele + '"' + L + '/><ellipse cx="50" cy="46" rx="21" ry="24" fill="' + pele + '"' + L + '/>'; }
  var SORRISO = '<path d="M42 57Q50 64 58 57" fill="none"' + L + '/>';
  var AV = {
    bone: ['Boné', function (c, t) { return cabeca('#f0c098') + olhos(48, 8) + SORRISO + '<path d="M28 40C28 14 72 14 72 40Z" fill="' + c + '"' + L + '/><path d="M44 40H84Q80 32 68 32Z" fill="' + t + '"' + L + '/>'; }],
    bigode: ['Bigode', function () { return cabeca('#e8b48a') + '<path d="M29 40C28 16 72 14 71 40C64 30 40 28 29 40Z" fill="#9a9aa2"' + L + '/>' + olhos(45, 8) + '<path d="M36 39L46 41M54 41L64 39" fill="none"' + L + '/><path d="M50 53C44 50 36 54 33 60C41 63 47 61 50 57C53 61 59 63 67 60C64 54 56 50 50 53Z" fill="#7b7b84"' + L + '/>'; }],
    oculos: ['Óculos', function () { return cabeca('#8d5a3b') + '<path d="M29 38C26 16 74 16 71 38C60 28 40 28 29 38Z" fill="#1d1a1a"' + L + '/>' + olhos(47, 9) + '<g fill="rgba(255,255,255,.35)"' + L + '><circle cx="41" cy="47" r="8"/><circle cx="59" cy="47" r="8"/></g>' + SORRISO; }],
    barba: ['Barba', function () { return cabeca('#d99f74') + '<path d="M29 48C30 82 70 82 71 48C64 56 58 52 50 52S36 56 29 48Z" fill="#4a2c18"' + L + '/>' + olhos(43, 8) + '<path d="M43 60Q50 65 57 60" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M38 28Q42 25 47 25" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>'; }],
    coque: ['Coque', function (c, t) { return '<circle cx="50" cy="15" r="10" fill="#6b3a1e"' + L + '/>' + cabeca('#f2c7a5') + '<path d="M28 44C24 14 76 14 72 44C68 32 58 28 48 28C38 30 32 34 28 44Z" fill="#6b3a1e"' + L + '/>' + olhos(47, 8) + '<path d="M42 57Q50 64 58 57Z" fill="#c8374a"' + L + '/><circle cx="28" cy="55" r="2.6" fill="' + t + '"/><circle cx="72" cy="55" r="2.6" fill="' + t + '"/>'; }],
    fone: ['Cabelo cacheado', function (c, t) { var h = '', p = [[28, 34], [33, 24], [43, 18], [55, 18], [66, 24], [72, 34], [26, 44], [74, 44]]; p.forEach(function (q) { h += '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="9" fill="#2a1712"' + L + '/>'; }); return h + cabeca('#70452c') + '<path d="M30 38C34 22 66 22 70 38C60 31 40 31 30 38Z" fill="#2a1712"/>' + olhos(47, 8) + SORRISO + '<path d="M73 52Q72 66 60 66" fill="none"' + L + '/><circle cx="59" cy="66" r="3" fill="' + t + '"' + L + '/>'; }],
    leao: ['Leão', function () { var j = ''; for (var i = 0; i < 12; i++) { var a = i * Math.PI / 6; j += '<circle cx="' + (50 + Math.cos(a) * 25).toFixed(1) + '" cy="' + (46 + Math.sin(a) * 25).toFixed(1) + '" r="10" fill="#b4581b"' + L + '/>'; } return j + '<circle cx="50" cy="46" r="24" fill="#f5b942"' + L + '/>' + olhos(42, 9) + '<ellipse cx="50" cy="56" rx="12" ry="9" fill="#fff0cf"/><path d="M45 50H55L50 56Z" fill="#1b1b22"/><path d="M50 56V59M43 60Q47 63 50 59Q53 63 57 60" fill="none"' + L + '/>'; }],
    coruja: ['Coruja', function () { return '<path d="M26 20L38 26H62L74 20C80 50 74 74 50 74S20 50 26 20Z" fill="#8a5a36"' + L + '/><g fill="#fff"' + L + '><circle cx="39" cy="42" r="12"/><circle cx="61" cy="42" r="12"/></g><circle cx="40" cy="43" r="5" fill="#1b1b22"/><circle cx="60" cy="43" r="5" fill="#1b1b22"/><path d="M45 52H55L50 62Z" fill="#ffb02e"' + L + '/>'; }],
    raposa: ['Raposa', function () { return '<path d="M22 14L42 26H58L78 14C80 34 78 46 72 54L50 74L28 54C22 46 20 34 22 14Z" fill="#ef7a26"' + L + '/><path d="M27 50C36 48 44 52 50 62C56 52 64 48 73 50L50 74Z" fill="#fff"/><path d="M28 23L36 28L29 34ZM72 23L64 28L71 34Z" fill="#1b1b22"/>' + olhos(43, 11) + '<circle cx="50" cy="70" r="4.5" fill="#1b1b22"/>'; }],
    urso: ['Urso', function () { return '<g fill="#7a4a2b"' + L + '><circle cx="30" cy="25" r="10"/><circle cx="70" cy="25" r="10"/><circle cx="50" cy="46" r="27"/></g><circle cx="30" cy="25" r="4" fill="#d9a87e"/><circle cx="70" cy="25" r="4" fill="#d9a87e"/><ellipse cx="50" cy="56" rx="13" ry="10" fill="#d9a87e"/>' + olhos(41, 10) + '<ellipse cx="50" cy="51" rx="5" ry="3.6" fill="#1b1b22"/><path d="M44 58Q50 64 56 58" fill="none"' + L + '/>'; }],
    cachorro: ['Cachorro', function () { return '<ellipse cx="50" cy="46" rx="25" ry="27" fill="#f3e3c8"' + L + '/><path d="M32 22C16 22 14 50 24 60C32 54 32 38 36 26ZM68 22C84 22 86 50 76 60C68 54 68 38 64 26Z" fill="#a8672f"' + L + '/>' + olhos(43, 10) + '<ellipse cx="50" cy="53" rx="6" ry="4.4" fill="#1b1b22"/><path d="M50 57V61M42 61Q46 65 50 61Q54 65 58 61" fill="none"' + L + '/><path d="M46 64H54V69Q50 74 46 69Z" fill="#ef6b7b"' + L + '/>'; }],
    capivara: ['Capivara', function () { return '<g fill="#8f6034"' + L + '><circle cx="33" cy="23" r="6"/><circle cx="67" cy="23" r="6"/><rect x="26" y="22" width="48" height="52" rx="19"/></g><rect x="32" y="48" width="36" height="25" rx="12" fill="#6f4724"/><path d="M35 40H42M58 40H65"' + L + '/><ellipse cx="44" cy="55" rx="2.6" ry="3.4" fill="#1b1b22"/><ellipse cx="56" cy="55" rx="2.6" ry="3.4" fill="#1b1b22"/><path d="M43 65Q50 69 57 65" fill="none"' + L + '/>'; }]
  };
  // a roupa usa as cores do time
  function avatar(id, tm) {
    var a = AV[id] || AV.bone, c = tm ? tm.colors[0] : '#1f6fb5', t = tm ? (tm.colors[1] || '#ffffff') : '#ffd400';
    return '<svg viewBox="0 0 100 100" role="img" aria-label="Técnico: ' + a[0] + '"><rect width="100" height="100" fill="#bfe3ef"/>' +
      '<path d="M12 102C14 78 32 70 50 70S86 78 88 102Z" fill="' + c + '"' + L + '/><path d="M38 71L50 86L62 71Z" fill="' + t + '"' + L + '/>' + a[1](c, t) + '</svg>';
  }

  /* ---------- taças (desenhos originais, uma forma por torneio) ---------- */
  var METAL = { facil: ['#f0b27a', '#8a4b1d'], medio: ['#f7f9fc', '#8c97a6'], dificil: ['#ffe88a', '#c48a08'], super: ['#dffcff', '#38b6e8'] };
  var uid = 0;
  function taca(comp, diff) {
    var m = METAL[diff], id = 'tc' + (++uid), f = m ? 'url(#' + id + ')' : 'rgba(255,255,255,.1)';
    var s = m ? L : ' stroke="rgba(255,255,255,.35)" stroke-width="2" stroke-dasharray="4 4"';
    var base = '<path d="M30 104H70V114H30Z" fill="' + (m ? '#2b2b33' : 'none') + '"' + s + '/>', corpo = {
      liga: '<path d="M26 16H74C74 50 66 64 55 68V88H64V104H36V88H45V68C34 64 26 50 26 16Z" fill="' + f + '"' + s + '/><path d="M26 24H12C12 44 20 52 31 52M74 24H88C88 44 80 52 69 52" fill="none"' + s + '/>',
      copa: '<path d="M34 10H66L62 58C60 70 55 74 55 84V94H66V104H34V94H45V84C45 74 40 70 38 58Z" fill="' + f + '"' + s + '/><path d="M35 24C14 24 16 56 39 62M65 24C86 24 84 56 61 62" fill="none"' + s + '/>',
      liberta: '<path d="M50 6L56 16H44ZM30 18H70C72 42 64 54 50 58C36 54 28 42 30 18Z" fill="' + f + '"' + s + '/><path d="M45 58H55L58 74H42ZM34 74H66V104H34Z" fill="' + f + '"' + s + '/><path d="M34 84H66M34 94H66" fill="none"' + s + '/>',
      mundial: '<circle cx="50" cy="32" r="23" fill="' + f + '"' + s + '/><path d="M27 32H73M50 9C36 20 36 44 50 55M50 9C64 20 64 44 50 55" fill="none"' + s + '/><path d="M34 52C38 72 42 80 40 104H60C58 80 62 72 66 52C58 60 42 60 34 52Z" fill="' + f + '"' + s + '/>'
    }[comp];
    return '<svg viewBox="0 0 100 120" aria-hidden="true">' + (m ? '<defs><linearGradient id="' + id + '" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="' + m[0] + '"/><stop offset="1" stop-color="' + m[1] + '"/></linearGradient></defs>' : '') + base + corpo + '</svg>';
  }

  /* ---------- faixa do técnico no menu ---------- */
  function timeDoMenu() { try { var c = JSON.parse(localStorage.getItem('fb-cfg') || '{}').teams[0]; return FB.teamById(c.cat, c.idx); } catch (e) { return null; } }
  function barra() {
    var p = atual(), n = perfil().trofeus.length, box = $('tecBar');
    box.innerHTML = '<span class="tec-av">' + avatar(p ? p.avatar : 'bone', timeDoMenu()) + '</span>' +
      '<div class="tec-id"><small>' + (p ? 'Técnico' : 'Você está como visitante') + '</small><b>' + (p ? esc(p.nome) : 'Crie o seu técnico') + '</b></div>' +
      '<button class="ghost" id="tecEdit">' + (p ? '✏️ Meu técnico' : '👤 Criar técnico') + '</button><button class="ghost" id="tecSala">🏆 Sala de troféus (' + n + ')</button>';
    $('tecEdit').onclick = function () { FB.Sound.init(); FB.Sound.click(); cadastro(p ? db.ativo : ''); };
    $('tecSala').onclick = function () { FB.Sound.init(); FB.Sound.click(); filtro = 'todas'; sala(); };
  }

  /* ---------- cadastro ---------- */
  function cadastro(id) {
    var p = id ? db.perfis[id] : null, av = p ? p.avatar : 'bone', tm = timeDoMenu();
    var outros = Object.keys(db.perfis).filter(function (k) { return k && k !== id; });
    var d = document.createElement('div'); d.className = 'modal'; d.id = 'cadastro';
    d.innerHTML = '<form class="card" novalidate><h2>' + (p ? 'Meu técnico' : 'Novo técnico') + '</h2>' +
      '<label class="campo">Nome do técnico<input type="text" id="cdNome" autocomplete="off" maxlength="18"></label>' +
      '<div class="campo">Escolha o seu desenho</div><div class="av-grid" id="cdAv"></div>' +
      '<p class="cd-erro" id="cdErro" role="alert"></p>' +
      '<button class="big" type="submit">Salvar</button>' +
      (outros.length ? '<div class="campo">Trocar de técnico</div><div class="tec-lista">' + outros.map(function (k) {
        return '<button type="button" class="ghost" data-tec="' + k + '"><span class="tec-av">' + avatar(db.perfis[k].avatar, tm) + '</span>' + esc(db.perfis[k].nome) + '</button>';
      }).join('') + '</div>' : '') +
      (p ? '<button class="ghost wide" type="button" id="cdNovo">Criar outro técnico</button>' : '') +
      (p ? '<button class="ghost wide" type="button" id="cdLevar">📤 Levar para outro aparelho</button>' : '') +
      '<button class="ghost wide" type="button" id="cdTrazer">📥 Trazer de outro aparelho</button>' +
      '<button class="ghost wide" type="button" id="cdFechar">Cancelar</button>' +
      '<p class="cd-nota">Fica salvo neste aparelho. Se você limpar os dados do navegador, o técnico e os troféus são apagados.</p></form>';
    document.body.appendChild(d);
    // os atalhos do jogo (F, P, V...) não podem disparar enquanto a pessoa digita
    d.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Escape') d.remove(); });
    var nm = $('cdNome'); nm.value = p ? p.nome : '';
    function grade() {
      $('cdAv').innerHTML = Object.keys(AV).map(function (k) { return '<button type="button" data-av="' + k + '" title="' + AV[k][0] + '" aria-pressed="' + (k === av) + '" class="tec-av' + (k === av ? ' on' : '') + '">' + avatar(k, tm) + '</button>'; }).join('');
      Array.prototype.forEach.call($('cdAv').children, function (b) { b.onclick = function () { av = b.dataset.av; grade(); }; });
    }
    grade();
    d.querySelector('form').onsubmit = function (e) {
      e.preventDefault();
      var nome = nm.value.trim(), igual = achar(nome);
      if (!nome) { $('cdErro').textContent = 'Escreva o nome do técnico.'; nm.focus(); return; }
      if (igual && igual !== id) { $('cdErro').textContent = 'Já existe um técnico com esse nome aqui. Escolha outro nome ou toque nele em "Trocar de técnico".'; nm.focus(); return; }
      if (!gravar(id, nome, av)) { $('cdErro').textContent = 'Este navegador não deixou salvar. Saia da janela anônima e tente de novo.'; return; }
      d.remove(); barra();
    };
    Array.prototype.forEach.call(d.querySelectorAll('[data-tec]'), function (b) { b.onclick = function () { db.ativo = b.dataset.tec; salvar(); d.remove(); barra(); }; });
    if (p) $('cdNovo').onclick = function () { d.remove(); cadastro(''); };
    if (p) $('cdLevar').onclick = function () { d.remove(); telaLevar(id); };
    $('cdTrazer').onclick = function () { d.remove(); telaTrazer(); };
    $('cdFechar').onclick = function () { d.remove(); };
    if (!p) nm.focus();
  }

  /* ---------- sala de troféus ---------- */
  function pct(s) { return s.J ? Math.round((s.V * 3 + s.E) / (s.J * 3) * 100) + '%' : '-'; }
  function sala() {
    var p = perfil(), nome = db.ativo ? p.nome : 'Visitante';
    var vale = function (t) { return filtro === 'todas' || t.diff === filtro; };
    var estante = COMPS.map(function (c) {
      var ts = p.trofeus.filter(function (t) { return t.comp === c[0] && vale(t); });
      return '<div class="prat"><h3>' + c[1] + ' <small>' + (ts.length ? ts.length + (ts.length > 1 ? ' títulos' : ' título') : 'nenhum título') + '</small></h3><div class="tacas">' +
        (ts.length ? ts.slice().reverse().map(function (t) {
          var n = DIFFS[nivel(t.diff)];
          return '<div class="taca">' + taca(t.comp, t.diff) + '<b><i data-chip="' + esc(t.time) + '"></i>' + esc(t.nome) + '</b><span class="nv nv-' + n[0] + '">' + n[2] + ' · ' + n[1] + '</span><small>Téc. ' + esc(nome) + '<br>' + esc(t.data) + '</small></div>';
        }).join('') : '<div class="taca vazia">' + taca(c[0], null) + '<small>A conquistar</small></div>') + '</div></div>';
    }).join('');
    var tot = zero(), linhas = Object.keys(p.times).filter(function (k) { return p.times[k][filtro]; }).map(function (k) {
      var s = p.times[k][filtro]; ['J', 'V', 'E', 'D', 'GP', 'GC'].forEach(function (x) { tot[x] += s[x]; });
      return { k: k, s: s, tit: p.trofeus.filter(function (t) { return t.time === k && vale(t); }).length };
    }).sort(function (a, b) { return b.s.J - a.s.J || b.s.V - a.s.V; });
    var bloco = function (v, l) { return '<div class="num"><b>' + v + '</b><small>' + l + '</small></div>'; };
    var stats = !linhas.length ? '<p class="nada">Nenhum jogo contra o computador ' + (filtro === 'todas' ? 'ainda' : 'nesta dificuldade') + '. Termine uma partida para ela aparecer aqui.</p>' :
      '<div class="nums">' + bloco(tot.J, 'jogos') + bloco(tot.V, 'vitórias') + bloco(pct(tot), 'aproveitamento') + bloco(tot.GP, 'gols feitos') + bloco(tot.GC, 'gols sofridos') + bloco(esc(time(linhas[0].k).name), 'time mais usado') + '</div>' +
      '<div class="tablewrap"><table class="standings"><thead><tr><th class="tn">Time</th><th>J</th><th>V</th><th>E</th><th>D</th><th>GP</th><th>GC</th><th>Aprov.</th><th>🏆</th></tr></thead><tbody>' +
      linhas.map(function (l) { var s = l.s; return '<tr><td class="tn"><i data-chip="' + l.k + '"></i>' + esc(time(l.k).name) + '</td><td>' + s.J + '</td><td>' + s.V + '</td><td>' + s.E + '</td><td>' + s.D + '</td><td>' + s.GP + '</td><td>' + s.GC + '</td><td>' + pct(s) + '</td><td>' + l.tit + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<div class="recs">' + linhas.map(function (l) {
        var s = l.s, g = s.goleada;
        return '<div class="rec"><b><i data-chip="' + l.k + '"></i>' + esc(time(l.k).name) + '</b><span>Maior vitória: ' + (g ? g.gp + ' × ' + g.gc + ' ' + esc(g.adv) : 'nenhuma ainda') + '</span><span>Vitórias seguidas: ' + s.melhor + ' (agora ' + s.seq + ')</span><span>Chutes a gol: ' + s.chutes + ' · Defesas: ' + s.defesas + ' · Faltas: ' + s.faltas + '</span></div>';
      }).join('') + '</div>';
    var box = $('sala');
    $('menu').classList.add('hidden'); box.classList.remove('hidden');
    box.innerHTML = '<div class="menu-wrap"><header class="brand sala-top"><span class="tec-av grande">' + avatar(db.ativo ? p.avatar : 'bone', linhas.length ? time(linhas[0].k) : timeDoMenu()) + '</span><div><h1>Sala de troféus</h1><p>' + (db.ativo ? 'Técnico ' + esc(nome) : 'Visitante: cadastre o técnico no menu para guardar com o seu nome') + '</p></div></header>' +
      '<div class="seg" id="salaDiff">' + [['todas', 'Todas']].concat(DIFFS).map(function (d) { return '<button data-v="' + d[0] + '" class="' + (filtro === d[0] ? 'on' : '') + '">' + d[1] + '</button>'; }).join('') + '</div>' +
      '<div class="estante">' + estante + '</div><h2>Estatísticas por time</h2>' + stats +
      '<p class="legend">Valem os jogos terminados contra o computador a partir da versão 1.22. A cor da taça é a da dificuldade mais fácil usada no torneio.</p>' +
      '<div class="play-row"><button class="big" id="salaVoltar">Voltar ao menu</button></div></div>';
    FB.Comp.paintChips(box);
    Array.prototype.forEach.call(box.querySelectorAll('#salaDiff button'), function (b) { b.onclick = function () { FB.Sound.click(); filtro = b.dataset.v; sala(); }; });
    $('salaVoltar').onclick = function () { box.classList.add('hidden'); FB.Menu.show(); };
  }

  /* ---------- na partida ---------- */
  function placar(tm) {
    var p = atual(), el = $('sbTec');
    el.classList.toggle('hidden', !p);
    el.innerHTML = p ? avatar(p.avatar, tm) : '';
    el.title = p ? 'Técnico ' + p.nome : '';
  }
  // cartão do técnico no fim de jogo; win: 0 vitória do técnico, 1 derrota, -1 empate
  function fim(win, tm) {
    var p = atual(), el = $('overTec'), t = novoTrofeu;
    novoTrofeu = null;
    el.classList.toggle('hidden', !p && !t);
    el.classList.toggle('festa', win === 0);
    var fala = t ? 'Campeão! Taça de ' + DIFFS[nivel(t.diff)][2].toLowerCase() + ' na sala de troféus.' : win === 0 ? 'Vitória do professor!' : win === 1 ? 'Cabeça erguida, tem o próximo jogo.' : 'Um ponto para cada lado.';
    el.innerHTML = (p ? '<span class="tec-av grande">' + avatar(p.avatar, tm) + '</span>' : '') + '<div><b>' + (p ? esc(p.nome) : 'Visitante') + '</b><span>' + fala + '</span></div>' + (t ? '<span class="taca-fim">' + taca(t.comp, t.diff) + '</span>' : '');
  }
  function noGol(tm) { var p = atual(); return p ? '<span class="tec-av gol">' + avatar(p.avatar, tm) + '</span>' : ''; }

  return { atual: atual, sufixo: sufixo, registrar: registrar, premiar: premiar, menorDiff: menorDiff, barra: barra, placar: placar, fim: fim, noGol: noGol };
})();
