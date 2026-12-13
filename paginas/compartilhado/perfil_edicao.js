// Janela "Editar dados" da tela Minha Conta (paciente e recepcionista).
// Cuida so da tela: monta o formulario, valida, reduz a foto e chama aoSalvar com o resultado.
// Quem usa decide onde gravar (cada perfil tem o seu armazenamento).
//
//   PerfilEdicao.abrir({
//     titulo, sub,
//     iniciais: "AC",                 // mostrado enquanto nao ha foto
//     foto: "data:image/jpeg;...",    // foto atual ("" = sem foto)
//     campos: [{ id, rotulo, tipo, valor, largo, bloqueado, obrigatorio, maxlength, mascara, opcoes, dica }],
//     aoSalvar: function (valores, foto) { ... return "mensagem de erro" para manter aberta }
//   })
//
//   tipo: "text" (padrao), "email", "tel", "date", "select" (use opcoes: ["A", "B"]).
//   mascara: "telefone" | "cep" | "numero".
//   foto: undefined = nao mexeu; "" = removeu; texto "data:..." = nova foto.
//   Em tipo "date" o valor entra e sai como "AAAA-MM-DD".

(function () {
  var LADO_FOTO = 256;

  var estilos = `
    .pe-overlay { position: fixed; inset: 0; z-index: 2000; display: none; align-items: center; justify-content: center;
      padding: 16px; background: rgba(15, 25, 35, 0.45); backdrop-filter: blur(2px); font-family: "Inter", sans-serif; }
    .pe-overlay.visivel { display: flex; }
    .pe-caixa { width: 100%; max-width: 620px; max-height: 92vh; overflow-y: auto; border-radius: 16px; background: #fff;
      color: #0f1923; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2); animation: peEntrar 0.2s ease; }
    @keyframes peEntrar { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
    .pe-topo { display: flex; align-items: flex-start; gap: 12px; padding: 20px 24px 14px; border-bottom: 1px solid #e3e8ef; }
    .pe-titulo { font-size: 17px; font-weight: 600; margin: 0; }
    .pe-sub { font-size: 13px; color: #6b7585; margin: 4px 0 0; }
    .pe-x { margin-left: auto; width: 30px; height: 30px; border: none; background: transparent; border-radius: 50%; color: #6b7585;
      cursor: pointer; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .pe-x:hover { background: rgba(15, 25, 35, 0.07); }
    .pe-corpo { padding: 18px 24px 6px; }
    .pe-foto-area { display: flex; align-items: center; gap: 18px; margin-bottom: 20px; }
    .pe-foto { width: 84px; height: 84px; border-radius: 50%; flex-shrink: 0; overflow: hidden; background: #1259c3; color: #fff;
      font-size: 26px; font-weight: 700; display: flex; align-items: center; justify-content: center; }
    .pe-foto img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .pe-foto-acoes { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    .pe-botao { display: inline-flex; align-items: center; gap: 7px; height: 38px; padding: 0 16px; border-radius: 8px; font-size: 13.5px;
      font-weight: 500; font-family: inherit; cursor: pointer; border: 1px solid #d3dbe7; background: #fff; color: #0f1923; }
    .pe-botao:hover { background: #f1f5fb; }
    .pe-botao-primario { background: #1259c3; border-color: #1259c3; color: #fff; }
    .pe-botao-primario:hover { background: #0e4ba5; }
    .pe-botao:disabled { opacity: 0.55; cursor: not-allowed; }
    .pe-dica-foto { flex-basis: 100%; font-size: 12px; color: #6b7585; margin: 2px 0 0; }
    .pe-grade { display: grid; grid-template-columns: 1fr 1fr; gap: 0 16px; }
    .pe-campo { display: block; margin-bottom: 14px; min-width: 0; }
    .pe-campo.largo { grid-column: 1 / -1; }
    .pe-rotulo { display: flex; align-items: center; gap: 8px; font-size: 12.5px; font-weight: 500; margin-bottom: 6px; }
    .pe-obrig { color: #dc2626; }
    .pe-bloq { font-size: 10.5px; font-weight: 400; color: #6b7585; background: rgba(15, 25, 35, 0.06); padding: 2px 7px; border-radius: 4px; }
    .pe-input { width: 100%; height: 40px; box-sizing: border-box; border: 1px solid #d3dbe7; border-radius: 8px; padding: 0 12px;
      font-size: 14px; font-family: inherit; color: #0f1923; background: #fff; outline: none; }
    .pe-input:focus { border-color: #1d64f2; box-shadow: 0 0 0 3px rgba(29, 100, 242, 0.12); }
    .pe-input:disabled { background: #eef1f5; color: #7a8594; cursor: not-allowed; }
    .pe-input.erro { border-color: #dc2626; box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.1); }
    .pe-dica { display: block; font-size: 11.5px; color: #6b7585; margin-top: 5px; }
    .pe-msg { min-height: 18px; margin: 0 24px; font-size: 13px; color: #dc2626; }
    .pe-rodape { display: flex; justify-content: flex-end; gap: 8px; padding: 12px 24px 20px; }
    html[data-tema="escuro"] .pe-caixa { background: #172334; color: #e6edf7; }
    html[data-tema="escuro"] .pe-topo { border-bottom-color: #2a3a52; }
    html[data-tema="escuro"] .pe-sub, html[data-tema="escuro"] .pe-dica, html[data-tema="escuro"] .pe-dica-foto,
    html[data-tema="escuro"] .pe-x { color: #9fb0c6; }
    html[data-tema="escuro"] .pe-x:hover { background: rgba(255, 255, 255, 0.08); }
    html[data-tema="escuro"] .pe-input { background: #1b2a3f; border-color: #2f4260; color: #e6edf7; }
    html[data-tema="escuro"] .pe-input:disabled { background: #141d2b; color: #7f8fa5; }
    html[data-tema="escuro"] .pe-botao { background: #1b2a3f; border-color: #2f4260; color: #e6edf7; }
    html[data-tema="escuro"] .pe-botao:hover { background: #22344d; }
    html[data-tema="escuro"] .pe-botao-primario { background: #2f6fe0; border-color: #2f6fe0; color: #fff; }
    html[data-tema="escuro"] .pe-bloq { background: rgba(255, 255, 255, 0.1); color: #9fb0c6; }
    html[data-tema="escuro"] .pe-msg, html[data-tema="escuro"] .pe-obrig { color: #f08a8a; }
    @media (max-width: 560px) {
      .pe-grade { grid-template-columns: 1fr; }
      .pe-foto-area { flex-direction: column; align-items: flex-start; }
      .pe-rodape { flex-direction: column-reverse; }
      .pe-rodape .pe-botao { justify-content: center; }
    }
  `;

  var overlay = null;
  var opcoes = null;
  var foto = undefined; // undefined = sem mudanca
  var focoAnterior = null;

  function esc(t) {
    return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function mascarar(tipo, v) {
    var d = String(v).replace(/\D/g, "");
    if (tipo === "telefone") {
      d = d.slice(0, 11);
      return d.replace(/^(\d{2})(\d)/, "($1) $2").replace(/(\d{4,5})(\d{4})$/, "$1-$2");
    }
    if (tipo === "cep") return d.slice(0, 8).replace(/^(\d{5})(\d)/, "$1-$2");
    if (tipo === "numero") return d.slice(0, 8);
    return v;
  }

  function campoHtml(c) {
    var id = "pe_" + c.id;
    var rotulo = esc(c.rotulo) + (c.obrigatorio && !c.bloqueado ? ' <span class="pe-obrig" aria-hidden="true">*</span>' : "") +
      (c.bloqueado ? ' <span class="pe-bloq">não editável</span>' : "");
    var controle;
    if (c.tipo === "select") {
      controle = '<select class="pe-input" id="' + id + '"' + (c.bloqueado ? " disabled" : "") + ">" +
        c.opcoes.map(function (o) {
          return '<option value="' + esc(o) + '"' + (o === c.valor ? " selected" : "") + ">" + esc(o) + "</option>";
        }).join("") + "</select>";
    } else {
      controle = '<input class="pe-input" id="' + id + '" type="' + (c.tipo || "text") + '" value="' + esc(c.valor) + '"' +
        (c.maxlength ? ' maxlength="' + c.maxlength + '"' : "") + (c.bloqueado ? " disabled" : "") +
        (c.tipo === "date" ? ' max="' + new Date().toISOString().slice(0, 10) + '"' : "") + " />";
    }
    return '<label class="pe-campo' + (c.largo ? " largo" : "") + '"><span class="pe-rotulo">' + rotulo + "</span>" + controle +
      (c.dica ? '<span class="pe-dica">' + esc(c.dica) + "</span>" : "") + "</label>";
  }

  function mostrarFoto() {
    var area = overlay.querySelector(".pe-foto");
    var atual = foto === undefined ? opcoes.foto : foto;
    area.innerHTML = atual ? '<img src="' + esc(atual) + '" alt="Foto de perfil">' : esc(opcoes.iniciais || "?");
    overlay.querySelector("[data-pe-remover]").hidden = !atual;
  }

  function mensagem(texto) {
    overlay.querySelector(".pe-msg").textContent = texto || "";
  }

  // corta no centro e reduz para caber no armazenamento do navegador
  function lerFoto(arquivo) {
    if (!arquivo) return;
    if (!/^image\/(png|jpe?g|webp|gif|bmp)$/.test(arquivo.type)) return mensagem("Escolha uma imagem (JPG, PNG ou WebP).");
    if (arquivo.size > 8 * 1024 * 1024) return mensagem("A imagem é grande demais. Use uma de até 8 MB.");
    var leitor = new FileReader();
    leitor.onerror = function () { mensagem("Não foi possível ler a imagem."); };
    leitor.onload = function () {
      var img = new Image();
      img.onerror = function () { mensagem("Não foi possível abrir essa imagem."); };
      img.onload = function () {
        var canvas = document.createElement("canvas");
        canvas.width = LADO_FOTO;
        canvas.height = LADO_FOTO;
        var menor = Math.min(img.width, img.height);
        var ctx = canvas.getContext("2d");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, LADO_FOTO, LADO_FOTO);
        ctx.drawImage(img, (img.width - menor) / 2, (img.height - menor) / 2, menor, menor, 0, 0, LADO_FOTO, LADO_FOTO);
        foto = canvas.toDataURL("image/jpeg", 0.85);
        mensagem("");
        mostrarFoto();
      };
      img.src = leitor.result;
    };
    leitor.readAsDataURL(arquivo);
  }

  function fechar() {
    if (!overlay || !overlay.classList.contains("visivel")) return;
    overlay.classList.remove("visivel");
    if (focoAnterior && focoAnterior.focus) focoAnterior.focus();
  }

  function salvar() {
    var valores = {};
    var invalido = null;
    opcoes.campos.forEach(function (c) {
      var el = overlay.querySelector("#pe_" + c.id);
      el.classList.remove("erro");
      if (c.bloqueado) return;
      var v = el.value.trim();
      valores[c.id] = v;
      if (c.obrigatorio && !v && !invalido) invalido = { el: el, msg: "Preencha o campo \"" + c.rotulo + "\"." };
      if (c.tipo === "email" && v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) && !invalido) invalido = { el: el, msg: "E-mail inválido." };
      if (c.mascara === "telefone" && v && [10, 11].indexOf(v.replace(/\D/g, "").length) === -1 && !invalido) invalido = { el: el, msg: "Telefone inválido. Use DDD + número." };
      if (c.mascara === "cep" && v && v.replace(/\D/g, "").length !== 8 && !invalido) invalido = { el: el, msg: "CEP inválido." };
      if (c.tipo === "date" && v && v > new Date().toISOString().slice(0, 10) && !invalido) invalido = { el: el, msg: "Data de nascimento inválida." };
    });
    if (invalido) {
      invalido.el.classList.add("erro");
      invalido.el.focus();
      return mensagem(invalido.msg);
    }
    var erro = opcoes.aoSalvar(valores, foto);
    if (erro) return mensagem(erro);
    fechar();
  }

  function criar() {
    var estilo = document.createElement("style");
    estilo.textContent = estilos;
    document.head.appendChild(estilo);

    overlay = document.createElement("div");
    overlay.className = "pe-overlay";
    overlay.innerHTML =
      '<div class="pe-caixa" role="dialog" aria-modal="true" aria-labelledby="peTitulo">' +
        '<div class="pe-topo"><div><h2 class="pe-titulo" id="peTitulo"></h2><p class="pe-sub"></p></div>' +
          '<button type="button" class="pe-x" data-pe-fechar aria-label="Fechar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button></div>' +
        '<div class="pe-corpo">' +
          '<div class="pe-foto-area"><div class="pe-foto" aria-hidden="true"></div><div class="pe-foto-acoes">' +
            '<label class="pe-botao" for="peArquivo"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>Trocar foto</label>' +
            '<input type="file" id="peArquivo" accept="image/*" hidden />' +
            '<button type="button" class="pe-botao" data-pe-remover>Remover foto</button>' +
            '<p class="pe-dica-foto">JPG, PNG ou WebP. A foto é recortada em formato quadrado.</p>' +
          "</div></div>" +
          '<div class="pe-grade"></div>' +
        "</div>" +
        '<p class="pe-msg" role="alert"></p>' +
        '<div class="pe-rodape"><button type="button" class="pe-botao" data-pe-fechar>Cancelar</button>' +
          '<button type="button" class="pe-botao pe-botao-primario" data-pe-salvar>Salvar alterações</button></div>' +
      "</div>";
    document.body.appendChild(overlay);

    overlay.addEventListener("click", function (e) {
      if (e.target === overlay || e.target.closest("[data-pe-fechar]")) fechar();
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") fechar(); });
    overlay.querySelector("[data-pe-salvar]").addEventListener("click", salvar);
    overlay.querySelector("[data-pe-remover]").addEventListener("click", function () { foto = ""; mostrarFoto(); });
    overlay.querySelector("#peArquivo").addEventListener("change", function (e) { lerFoto(e.target.files[0]); e.target.value = ""; });
    overlay.querySelector(".pe-caixa").addEventListener("keydown", function (e) {
      if (e.key === "Enter" && e.target.tagName === "INPUT" && e.target.type !== "file") { e.preventDefault(); salvar(); }
    });
    overlay.querySelector(".pe-grade").addEventListener("input", function (e) {
      var c = opcoes.campos.filter(function (x) { return "pe_" + x.id === e.target.id; })[0];
      if (c && c.mascara) e.target.value = mascarar(c.mascara, e.target.value);
    });
  }

  function abrir(o) {
    if (!overlay) criar();
    opcoes = o;
    foto = undefined;
    focoAnterior = document.activeElement;
    overlay.querySelector(".pe-titulo").textContent = o.titulo || "Editar dados";
    overlay.querySelector(".pe-sub").textContent = o.sub || "";
    overlay.querySelector(".pe-grade").innerHTML = o.campos.map(campoHtml).join("");
    // aplica a mascara nos valores que ja vieram preenchidos
    o.campos.forEach(function (c) {
      if (c.mascara && !c.bloqueado) { var el = overlay.querySelector("#pe_" + c.id); el.value = mascarar(c.mascara, el.value); }
    });
    mensagem("");
    mostrarFoto();
    overlay.classList.add("visivel");
    var primeiro = overlay.querySelector(".pe-input:not(:disabled)");
    if (primeiro) primeiro.focus();
  }

  // converte "05/02/1992" <-> "1992-02-05" (o paciente guarda a data no formato brasileiro)
  function brParaIso(t) {
    var m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t || "");
    return m ? m[3] + "-" + m[2] + "-" + m[1] : "";
  }
  function isoParaBr(t) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t || "");
    return m ? m[3] + "/" + m[2] + "/" + m[1] : "";
  }

  // mostra a foto (ou as iniciais) dentro de um elemento redondo
  function desenharAvatar(el, fotoSrc, iniciais) {
    if (!el) return;
    if (fotoSrc) {
      el.textContent = "";
      var img = document.createElement("img");
      img.src = fotoSrc;
      img.alt = "";
      img.style.cssText = "width:100%;height:100%;object-fit:cover;border-radius:50%;display:block";
      el.appendChild(img);
    } else {
      el.textContent = iniciais;
    }
  }

  window.PerfilEdicao = { abrir: abrir, brParaIso: brParaIso, isoParaBr: isoParaBr, desenharAvatar: desenharAvatar };
})();
