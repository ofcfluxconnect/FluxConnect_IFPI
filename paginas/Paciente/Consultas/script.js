// Minhas Consultas: proximas, realizadas e canceladas, com busca, filtro, ordem e paginas.
// Os dados vem de compartilhado/paciente_dados.js; cancelar e reagendar ficam salvos no navegador.
// Abrir com ?aba=realizadas ou ?aba=canceladas ja mostra aquela lista.

var POR_PAGINA = 4;
var estado = { aba: "proximas", pagina: 1, busca: "", situacao: "", ordem: "proxima" };

function semAcento(texto) {
  return String(texto).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function filtrarEOrdenar(lista) {
  var termo = semAcento(estado.busca.trim());
  var filtradas = lista.filter(function (c) {
    if (estado.situacao && c.status !== estado.situacao) return false;
    return !termo || semAcento(c.medico + " " + c.especialidade + " " + c.local).indexOf(termo) !== -1;
  });
  return filtradas.sort(function (a, b) {
    if (estado.ordem === "az") return a.medico.localeCompare(b.medico);
    if (estado.ordem === "za") return b.medico.localeCompare(a.medico);
    var ordem = (a.data + a.hora).localeCompare(b.data + b.hora);
    // realizadas e canceladas: "mais proxima" = a mais recente
    var inverter = estado.aba === "proximas" ? estado.ordem === "distante" : estado.ordem === "proxima";
    return inverter ? -ordem : ordem;
  });
}

function renderizar() {
  var listas = { proximas: Paciente.proximas(), realizadas: Paciente.realizadas(), canceladas: Paciente.canceladas() };

  document.getElementById("numProximas").textContent = document.getElementById("contProximas").textContent = listas.proximas.length;
  document.getElementById("numRealizadas").textContent = document.getElementById("contRealizadas").textContent = listas.realizadas.length;
  document.getElementById("numCanceladas").textContent = document.getElementById("contCanceladas").textContent = listas.canceladas.length;

  var semanas = Paciente.serieSemanas(listas.proximas, 4);
  RecepcaoComp.grafico(document.getElementById("grafProximas"), semanas.valores, { tipo: "barras", rotulos: semanas.rotulos, unidade: ["consulta", "consultas"] });
  var meses = Paciente.serieMeses(listas.realizadas, 6);
  RecepcaoComp.grafico(document.getElementById("grafRealizadas"), meses.valores, { rotulos: meses.rotulos, unidade: ["consulta", "consultas"] });

  document.querySelectorAll("[data-aba]").forEach(function (b) {
    var ativo = b.dataset.aba === estado.aba;
    b.classList.toggle("ativo", ativo && b.classList.contains("filtro"));
    b.setAttribute("aria-pressed", ativo);
  });

  // o filtro de situacao so faz sentido nas proximas (confirmada ou pendente)
  var seletor = document.getElementById("filtroStatus");
  seletor.hidden = estado.aba !== "proximas";
  if (seletor.hidden) estado.situacao = "";

  var filtradas = filtrarEOrdenar(listas[estado.aba]);
  var totalPaginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  if (estado.pagina > totalPaginas) estado.pagina = totalPaginas;
  var inicio = (estado.pagina - 1) * POR_PAGINA;
  var daPagina = filtradas.slice(inicio, inicio + POR_PAGINA);

  document.getElementById("listaConsultas").innerHTML = daPagina.map(function (c) { return PacienteUI.cartaoConsulta(c); }).join("") ||
    '<li class="estado-vazio"><strong>Nenhuma consulta encontrada</strong>' +
    (estado.busca.trim() || estado.situacao ? "Tente outro nome ou limpe os filtros." : "Não há consultas nesta lista.") + "</li>";

  document.getElementById("chipRegistros").textContent = filtradas.length + (filtradas.length === 1 ? " consulta" : " consultas");
  document.getElementById("textoRodape").textContent = filtradas.length
    ? "Mostrando " + (inicio + 1) + "–" + (inicio + daPagina.length) + " de " + filtradas.length
    : "";
  RecepcaoComp.paginacao(document.getElementById("paginacao"), estado.pagina, totalPaginas);
}

function mudar(campo, valor) {
  estado[campo] = valor;
  estado.pagina = 1;
  renderizar();
}

document.addEventListener("DOMContentLoaded", function () {
  var aba = new URLSearchParams(location.search).get("aba");
  if (aba === "realizadas" || aba === "canceladas") estado.aba = aba;
  renderizar();

  document.querySelectorAll("[data-aba]").forEach(function (b) {
    b.addEventListener("click", function () { mudar("aba", b.dataset.aba); });
  });
  document.getElementById("busca").addEventListener("input", function (ev) { mudar("busca", ev.target.value); });
  document.getElementById("filtroStatus").addEventListener("change", function (ev) { mudar("situacao", ev.target.value); });
  document.getElementById("ordenar").addEventListener("change", function (ev) { mudar("ordem", ev.target.value); });
  document.getElementById("paginacao").addEventListener("click", function (ev) {
    var botao = ev.target.closest("[data-pag]");
    if (!botao || botao.disabled) return;
    estado.pagina = +botao.dataset.pag;
    renderizar();
  });

  // Reagendar, Cancelar e Ver detalhes dos cartoes
  PacienteUI.ligarAcoes(document.getElementById("listaConsultas"), renderizar);
});
