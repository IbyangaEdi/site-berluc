/* Menu, simulador, formulário, filtros e compartilhamento. O site funciona sem isto; aqui fica o que é interativo. */
(function () {
  var $ = function (s, e) { return (e || document).querySelector(s); };
  var $$ = function (s, e) { return Array.prototype.slice.call((e || document).querySelectorAll(s)); };

  // ---- menu do celular
  var botao = $('.topo__botao'), menu = $('#menu');
  function abre(sim) {
    menu.classList.toggle('aberto', sim);
    botao.setAttribute('aria-expanded', String(sim));
  }
  botao.addEventListener('click', function () { abre(botao.getAttribute('aria-expanded') !== 'true'); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) abre(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && botao.getAttribute('aria-expanded') === 'true') { abre(false); botao.focus(); }
  });

  // ---- simulador
  var form = $('[data-simulador]');
  if (form) {
    var planos = JSON.parse(form.dataset.planos);
    var nomes = { imovel: 'imóvel', auto: 'automóvel', moto: 'moto' };
    var valor = $('#sim-valor'), barra = $('#sim-valor-barra'), prazo = $('#sim-prazo'), taxa = $('#sim-taxa');
    var s = function (n) { return $('[data-s="' + n + '"]', form); };
    var reais = function (v) { return 'R$\u00a0' + Math.round(v).toLocaleString('pt-BR'); };
    var le = function (t) { return parseFloat(String(t).replace(/[^\d,]/g, '').replace(',', '.')); };
    var tipo = function () { return form.elements.tipo.value; };
    var modo = function () { return form.elements.modo.value; };
    var link = $('[data-zap-sim]', form), numeroZap = link.href.split('?')[0];

    var pinta = function (r) { r.style.setProperty('--p', (100 * (r.value - r.min) / (r.max - r.min)) + '%'); };
    var limita = function (v, r) { return Math.min(Math.max(v, +r.min), +r.max); };
    var fator = function () { var t = le(taxa.value); return 1 + (isFinite(t) ? Math.min(t, 100) : 0) / 100; };

    // limites da barra: pelo crédito usa a planilha; pela parcela, o equivalente no prazo médio
    function limites() {
      var p = planos[tipo()], porParcela = modo() === 'parcela';
      var passo = porParcela ? (p[0] / p[7] > 200 ? 50 : 10) : p[2];
      var f = function (c) { return porParcela ? Math.round(c * (1 + p[8] / 100) / p[7] / passo) * passo : c; };
      barra.min = f(p[0]); barra.max = f(p[1]); barra.step = passo;
      $('[data-min]', form).textContent = reais(barra.min);
      $('[data-max]', form).textContent = reais(barra.max);
      $('[data-rotulo]', form).textContent = porParcela ? 'Valor da parcela' : 'Valor do crédito';
      return f(p[3]);
    }

    function conta(v) {
      var n = +prazo.value, f = fator(), porParcela = modo() === 'parcela';
      var credito = porParcela ? v * n / f : v, total = credito * f, parcela = total / n;
      s('rotulo').textContent = porParcela ? 'Crédito estimado' : 'Parcela estimada';
      s('numero').textContent = reais(porParcela ? credito : parcela);
      s('sub').textContent = porParcela ? 'pagando ' + reais(parcela) + ' por mês, em ' + n + ' meses' : 'por mês, em ' + n + ' meses';
      s('credito').textContent = reais(credito);
      s('taxa').textContent = reais(total - credito);
      s('p-taxa').textContent = (Math.round((f - 1) * 1e4) / 100).toLocaleString('pt-BR') + '%';
      s('total').textContent = reais(total);
      s('b-credito').style.width = 100 / f + '%';
      s('b-taxa').style.width = 100 - 100 / f + '%';
      $('[data-prazo]', form).textContent = n + ' meses';
      [barra, prazo].forEach(pinta);
      link.href = numeroZap + '?text=' + encodeURIComponent(('Olá! Simulei no site um consórcio de ' + nomes[tipo()] + ': crédito de ' + reais(credito) +
        ' em ' + n + ' meses, parcela estimada de ' + reais(parcela) + '. Quero ver opções.').replace(/\u00a0/g, ' '));
    }

    function troca(tudo) {
      var p = planos[tipo()], inicial = limites();
      if (tudo) {
        prazo.min = p[4]; prazo.max = p[5]; prazo.step = p[6]; prazo.value = p[7];
        $('[data-pmin]', form).textContent = p[4] + ' meses';
        $('[data-pmax]', form).textContent = p[5] + ' meses';
        taxa.value = String(p[8].toFixed(1)).replace('.', ',');
      }
      barra.value = inicial;
      valor.value = reais(inicial);
      conta(inicial);
    }

    $$('[name=tipo]', form).forEach(function (r) { r.addEventListener('change', function () { troca(true); }); });
    $$('[name=modo]', form).forEach(function (r) { r.addEventListener('change', function () { troca(false); }); });
    barra.addEventListener('input', function () { valor.value = reais(barra.value); conta(+barra.value); });
    prazo.addEventListener('input', function () { conta(le(valor.value) || +barra.value); });
    taxa.addEventListener('input', function () { conta(le(valor.value) || +barra.value); });
    valor.addEventListener('input', function () {
      var v = le(valor.value);
      if (v > 0) { barra.value = v; conta(limita(v, barra)); }
    });
    valor.addEventListener('focus', function () { valor.select(); });
    valor.addEventListener('blur', function () {
      var v = limita(le(valor.value) || +barra.value, barra);
      barra.value = v; valor.value = reais(v); conta(v);
    });
    taxa.addEventListener('blur', function () { if (!isFinite(le(taxa.value))) taxa.value = String(planos[tipo()][8].toFixed(1)).replace('.', ','); conta(le(valor.value)); });
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    // o navegador pode restaurar campos ao voltar para a página: recomeça do tipo marcado
    troca(true);
  }

  // ---- formulário "Tenho interesse": o pedido vai por e-mail e o WhatsApp abre em outra janela com a mensagem pronta
  var pedido = $('[data-interesse]');
  if (pedido) {
    var iValor = $('#int-valor'), iEmail = $('#int-email'), iZap = $('#int-zap'), enviar = $('button', pedido), aviso = $('[role=status]', pedido);
    var digitos = function (t) { return t.replace(/\D/g, ''); };
    var dinheiro = function (t) { // aceita centavos enquanto a pessoa digita; eles somem ao sair do campo
      var p = t.split(','), n = digitos(p[0]).replace(/^0+/, '').slice(0, 8);
      return n && 'R$ ' + n.replace(/\B(?=(\d{3})+$)/g, '.') + (p.length > 1 ? ',' + digitos(p[1]).slice(0, 2) : '');
    };
    var telefone = function (t) {
      if (/^\s*\+(?!55)/.test(t)) return '+' + digitos(t).slice(0, 15); // número de outro país fica como foi escrito
      var n = digitos(t).replace(/^0+/, '');
      n = (n.length > 11 ? n.replace(/^55/, '') : n).slice(0, 11);
      var meio = n.length > 10 ? 7 : 6;
      return n.length < 3 ? n && '(' + n : '(' + n.slice(0, 2) + ') ' + n.slice(2, meio) + (n.length > meio ? '-' + n.slice(meio) : '');
    };
    // escreve no formato certo sem tirar o cursor do lugar quando a correção é no meio
    var mascara = function (campo, formata) {
      campo.addEventListener('input', function () {
        var noFim = campo.selectionEnd === campo.value.length, depois = digitos(campo.value.slice(campo.selectionEnd)).length;
        campo.value = formata(campo.value);
        if (noFim || document.activeElement !== campo) return;
        var i = campo.value.length;
        while (i > 0 && depois > 0) if (/\d/.test(campo.value.charAt(--i))) depois -= 1;
        while (i > 0 && /\D/.test(campo.value.charAt(i - 1))) i -= 1;
        campo.setSelectionRange(i, i);
      });
    };
    mascara(iValor, dinheiro);
    mascara(iZap, telefone);
    iValor.addEventListener('blur', function () { iValor.value = dinheiro(iValor.value.split(',')[0]); });

    var regras = [
      [$('fieldset', pedido), 'int-tipo-erro', function () { return pedido.elements.Tipo.value !== ''; }],
      [iValor, 'int-valor-erro', function () { return +digitos(iValor.value.split(',')[0]) >= 1000; }],
      [iEmail, 'int-email-erro', function () { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(iEmail.value.trim()); }],
      [iZap, 'int-zap-erro', function () { return digitos(iZap.value).length >= (iZap.value.charAt(0) === '+' ? 8 : 10); }]
    ];
    var confere = function (r) {
      var certo = r[2]();
      document.getElementById(r[1]).hidden = certo;
      r[0].setAttribute('aria-invalid', String(!certo));
      if (certo) r[0].removeAttribute('aria-describedby'); else r[0].setAttribute('aria-describedby', r[1]);
      return certo;
    };
    // depois de um erro, o aviso some assim que o campo fica certo
    pedido.addEventListener('input', function (e) {
      regras.forEach(function (r) { if (r[0].contains(e.target) && r[0].getAttribute('aria-invalid') === 'true') confere(r); });
    });
    pedido.noValidate = true; // os avisos do próprio navegador não aparecem dentro do Instagram
    pedido.addEventListener('submit', function (e) {
      e.preventDefault();
      var erradas = regras.filter(function (r) { return !confere(r); });
      if (erradas.length) { ($('input', erradas[0][0]) || erradas[0][0]).focus(); return; }
      var tipo = pedido.elements.Tipo.value, dados = new FormData(pedido), rotulo = enviar.innerHTML, foi = false, janela;
      dados.set('subject', 'Tenho interesse: ' + tipo + ', ' + iValor.value);
      var zap = function (final) {
        return pedido.dataset.interesse + '?text=' + encodeURIComponent('Olá! Tenho interesse em uma cota contemplada de ' + tipo.toLowerCase() +
          ' no valor de ' + iValor.value + '.' + final);
      };
      var segue = function (chegou) {
        if (foi) return;
        foi = true;
        // se o e-mail falhar, o endereço do cliente vai na mensagem e o pedido não se perde
        var link = zap(chegou === true ? '' : ' Meu e-mail: ' + iEmail.value.trim());
        aviso.innerHTML = (chegou === true ? 'Pedido enviado.' : 'Falta só mandar a mensagem no WhatsApp.') + ' <a href="' + link + '" target="_blank" rel="noopener">Abrir o WhatsApp</a>';
        enviar.disabled = false;
        enviar.innerHTML = rotulo;
        if (!janela) location.href = link; // a nova janela foi bloqueada: o WhatsApp abre nesta
      };
      enviar.disabled = true;
      enviar.textContent = 'Enviando...';
      aviso.textContent = '';
      setTimeout(segue, 7000); // ninguém fica preso esperando o e-mail
      fetch(pedido.action, { method: 'POST', body: dados, headers: { Accept: 'application/json' }, keepalive: true })
        .then(function (r) { return r.json(); })
        .then(function (r) { segue(r.success === true); })
        .catch(function () { segue(false); });
      // tem que ser já no clique: se esperasse o e-mail, o navegador bloquearia a nova janela
      janela = window.open(zap(''), '_blank');
      if (janela) janela.opener = null;
    });
  }

  // ---- filtros do blog e das cotas: um item aparece quando passa em todos os grupos
  var grupos = $$('[data-filtros]');
  grupos.forEach(function (grupo) {
    var itens = $$('.' + grupo.dataset.filtros), botoes = $$('button', grupo);
    var irmaos = grupos.filter(function (g) { return g.dataset.filtros === grupo.dataset.filtros; });
    function conhece(v) { return botoes.some(function (b) { return b.dataset.v === v; }); }
    function filtra(v) {
      botoes.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); });
      var ativos = irmaos.map(function (g) { return { campo: g.dataset.campo, botao: $('[aria-pressed=true]', g) }; })
        .filter(function (a) { return a.botao.dataset.v !== ''; });
      var sobra = 0;
      itens.forEach(function (i) {
        i.hidden = ativos.some(function (a) { return i.dataset[a.campo] !== a.botao.dataset.v; });
        if (!i.hidden) sobra += 1;
      });
      if (itens[0]) itens[0].parentNode.classList.toggle('filtrada', ativos.length > 0);
      if (grupo.dataset.filtros === 'cota') resumo(ativos, sobra);
    }
    // nas cotas, conta o resultado em palavras e leva a escolha para o pedido no WhatsApp
    function resumo(ativos, n) {
      var escolha = ativos.map(function (a) { return a.campo === 'marca' ? ' ' + a.botao.textContent : ' de ' + a.botao.textContent.toLowerCase(); }).join('');
      $('.vitrine__conta').textContent = n ? n + (n > 1 ? ' cotas' : ' cota') + escolha : 'Nenhuma cota' + escolha + ' publicada agora. Peça pelo botão abaixo.';
      var pedir = $('[data-pedir]');
      pedir.href = pedir.href.split('?')[0] + '?text=' + encodeURIComponent('Olá! Procuro uma cota contemplada' + escolha + ' e quero saber o que há disponível.');
    }
    grupo.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      filtra(b.dataset.v);
      if ('endereco' in grupo.dataset) {
        // deixa o filtro no endereço, para o link poder ser compartilhado (alguns navegadores não permitem em arquivo local)
        try { history.replaceState(null, '', b.dataset.v ? '#' + b.dataset.v : location.pathname + location.search); } catch (erro) { /* o filtro funciona mesmo assim */ }
      }
    });
    if ('endereco' in grupo.dataset) {
      var peloEndereco = function () { if (conhece(location.hash.slice(1))) filtra(location.hash.slice(1)); };
      peloEndereco();
      window.addEventListener('hashchange', peloEndereco);
    }
  });

  // ---- compartilhar o post
  var comp = $('[data-compartilhar]'), copiar = $('[data-copiar]');
  if (comp && /^http/.test(location.protocol)) comp.href = 'https://wa.me/?text=' + encodeURIComponent($('h1').textContent + ' ' + location.href.split('#')[0]);
  if (copiar) copiar.addEventListener('click', function () {
    var fim = function (t) { copiar.textContent = t; setTimeout(function () { copiar.textContent = 'Copiar link'; }, 2200); };
    var url = location.href.split('#')[0];
    var antigo = function () { // caminho para navegadores sem a função moderna de copiar
      var campo = document.createElement('textarea'), deu = false;
      campo.value = url; campo.setAttribute('readonly', ''); campo.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(campo); campo.select();
      try { deu = document.execCommand('copy'); } catch (erro) { deu = false; }
      campo.remove(); copiar.focus();
      fim(deu ? 'Link copiado' : 'Copie pela barra de endereço');
    };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { fim('Link copiado'); }, antigo);
    else antigo();
  });
})();
