// Pecas de tela usadas pelas telas do bioquimico (amostras, analises e laudos):
//   LabUI.icones                 -> icones em SVG
//   LabUI.badge(status)          -> etiqueta colorida da etapa da amostra
//   LabUI.cartao(a, acoesHtml)   -> cartao de uma amostra na lista
//   LabUI.situacaoTag(situacao)  -> etiqueta "Normal", "Acima", "Crítico alto"...
//   LabUI.semAcento(texto)
// Precisa de profissional_dados.js (Profissional.escapar) e laboratorio_dados.js.

(function () {
  var e = Profissional.escapar;

  function svg(tamanho, conteudo, grossura) {
    return '<svg width="' + tamanho + '" height="' + tamanho + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (grossura || 2) +
      '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + conteudo + "</svg>";
  }

  var icones = {
    pessoa: svg(16, '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>'),
    estetoscopio: svg(16, '<path d="M4.8 2.6A2 2 0 1 0 3 6h3a2 2 0 1 0-1.8-3.4"/><path d="M4.5 6v5a5.5 5.5 0 0 0 11 0V6"/><path d="M19.5 13a2.5 2.5 0 1 0 0 5"/><path d="M22 15.5v2A4.5 4.5 0 0 1 17.5 22h-1A4.5 4.5 0 0 1 12 17.5"/>'),
    tubo: svg(16, '<path d="M14.5 2v17.5a2.5 2.5 0 0 1-5 0V2"/><path d="M8.5 2h7"/><path d="M14.5 16h-5"/>'),
    relogio: svg(16, '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>'),
    info: svg(16, '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>'),
    alerta: svg(16, '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>'),
    check: svg(16, '<polyline points="5 12.5 10 17.5 19 7.5"/>', 2.4),
    fechar: svg(16, '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>'),
    microscopio: svg(16, '<path d="M6 18h8"/><path d="M3 22h18"/><path d="M14 22a7 7 0 1 0 0-14h-1"/><path d="M9 14h2"/><path d="M9 12a2 2 0 0 1-2-2V6h6v4a2 2 0 0 1-2 2Z"/><path d="M12 6V3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3"/>'),
    olho: svg(16, '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>'),
    laudo: svg(16, '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><polyline points="9 15 11 17 15 13"/>')
  };

  // etapa da amostra -> [texto, cor da etiqueta, cor do cartao] (as mesmas classes das outras visoes)
  var etapas = {
    "a-receber": ["A receber", "badge-aguardando", "cartao-aguardando"],
    "em-analise": ["Em análise", "badge-agendado", "cartao-triado"],
    "a-liberar": ["A liberar", "badge-pendente", "cartao-solicitado"],
    "liberado": ["Liberado", "badge-confirmada", "cartao-realizado"],
    "rejeitada": ["Rejeitada", "badge-cancelada", "cartao-cancelado"]
  };

  function badge(status) {
    return '<span class="badge ' + etapas[status][1] + '"><span class="badge-ponto"></span>' + etapas[status][0] + "</span>";
  }

  function situacaoTag(situacao) {
    if (!situacao) return '<span class="tag-sit sit-vazio">—</span>';
    var classe = situacao === "normal" ? "sit-normal" : situacao.indexOf("critico") === 0 || situacao === "invalido" ? "sit-critico" : "sit-alterado";
    return '<span class="tag-sit ' + classe + '">' + Laboratorio.rotulosSituacao[situacao] + "</span>";
  }

  function semAcento(texto) {
    return String(texto).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  }

  function cartao(a, acoes) {
    var p = a.paciente;
    var r = a.registro;
    var alerta = "";
    if (a.status === "rejeitada") {
      alerta = '<p class="cartao-linha cartao-alerta">' + icones.alerta + "Rejeitada: " + e(r.rejeicao.motivo) +
        (r.rejeicao.observacao ? " — " + e(r.rejeicao.observacao) : "") + " · aguardando recoleta pela enfermagem</p>";
    } else if (a.status === "a-liberar" && a.critico) {
      alerta = '<p class="cartao-linha cartao-alerta">' + icones.alerta + "Valor crítico: comunique o solicitante e libere o laudo</p>";
    } else if ((r.retificacoes || []).length && a.status !== "liberado") {
      alerta = '<p class="cartao-linha cartao-alerta">' + icones.info + "Laudo em retificação: " + e(r.retificacoes[r.retificacoes.length - 1].motivo) + "</p>";
    }

    return '<li class="cartao-item ' + etapas[a.status][2] + (a.urgente && a.status !== "liberado" ? " cartao-com-alerta" : "") + '">' +
      '<div class="bloco-data"><span class="bloco-dia bloco-horario">' + Laboratorio.hora(a.coleta.data) + '</span><span class="bloco-mes">' + e(a.ficha.setor.toUpperCase()) + "</span></div>" +
      '<div class="cartao-info">' +
        '<p class="cartao-titulo">' + e(a.exame) + (a.urgente ? ' <span class="tag-sit sit-critico">Urgente</span>' : "") + "</p>" +
        '<p class="cartao-linha">' + icones.pessoa + e(p.nome) + " · #" + e(p.id) + (p.idade ? " · " + p.idade + " anos · " + e(p.sexo) : "") + "</p>" +
        '<p class="cartao-linha">' + icones.estetoscopio + "Solicitado por " + e(a.medico) + "</p>" +
        '<p class="cartao-linha">' + icones.tubo + e(a.ficha.material) + " · " + e(a.ficha.tubo) + "</p>" +
        '<p class="cartao-linha">' + icones.relogio + "Coletada " + Laboratorio.tempoDesde(a.coleta.data) + " por " + e(a.coleta.autor) +
          (a.coleta.observacao ? " — " + e(a.coleta.observacao) : "") + "</p>" +
        alerta +
      "</div>" +
      '<div class="cartao-lado">' + badge(a.status) + '<div class="cartao-acoes">' + (acoes || "") + "</div></div>" +
    "</li>";
  }

  window.LabUI = { icones: icones, badge: badge, etapas: etapas, situacaoTag: situacaoTag, semAcento: semAcento, cartao: cartao };
})();
