// Script du site : vidéos d'ambiance, apparition des blocs, recherche d'entreprise et classement. Tout reste lisible sans lui.
{
  const $ = i => document.getElementById(i), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';'), plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const num = (v, d) => v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const money = v => v >= 999950e3 ? num(v / 1e9, 1) + (+(v / 1e9).toFixed(1) < 2 ? ' bilhão' : ' bilhões') : v >= 999950 ? num(v / 1e6, 1) + (+(v / 1e6).toFixed(1) < 2 ? ' milhão' : ' milhões') : v >= 1000 ? num(v / 1000, 0) + ' mil' : num(v, 2);

  // Vidéos : chargées seulement à l'écran, jamais si la personne limite les animations ou les données.
  const videos = [...document.querySelectorAll('video[data-src]')], button = document.querySelector('.pausa');
  let paused = false;
  if (!calm && !navigator.connection?.saveData && 'IntersectionObserver' in window) {
    const see = new IntersectionObserver(list => { for (const { target: v, isIntersecting } of list) {
      if (!isIntersecting || paused) { v.pause(); continue; }
      if (!v.src) v.src = innerWidth < 700 && v.dataset.srcP || v.dataset.src;
      v.play().then(() => v.classList.add('viva'), () => {});
    } });
    videos.forEach(v => see.observe(v));
    if (button) { button.hidden = false; button.addEventListener('click', () => { paused = !paused; videos.forEach(v => paused ? v.pause() : v.src && v.play().catch(() => {})); button.textContent = paused ? 'Retomar o vídeo' : 'Pausar o vídeo'; document.body.classList.toggle('parado', paused); }); }
  }
  // Apparition : la classe n'est posée que sur les blocs encore sous l'écran, donc rien ne clignote au chargement.
  if (!calm && 'IntersectionObserver' in window) {
    const show = new IntersectionObserver(list => { for (const e of list) if (e.isIntersecting) { e.target.classList.add('visto'); show.unobserve(e.target); } }, { rootMargin: '0px 0px -8% 0px' });
    for (const el of document.querySelectorAll('.saldo,.podio,.negocios,.atalhos,.motivos,.como')) if (el.getBoundingClientRect().top > innerHeight * 0.9) { el.classList.add('espera'); show.observe(el); }
  }

  if ($('d')) {
    const all = JSON.parse($('d').textContent).map(([id, name, codes, net, count, star]) => ({ id, name, codes, net, count, star, key: plain(name + ' ' + codes) }));
    const input = $('q'), box = $('sugestoes');
    const found = () => { const q = plain(input.value.trim()); return q ? all.filter(c => c.key.includes(q)).sort((a, b) => !a.key.startsWith(q) - !b.key.startsWith(q) || (b.count || 0) - (a.count || 0)).slice(0, 6) : []; };
    const suggest = () => { const list = found(), q = input.value.trim(); box.hidden = !q; box.innerHTML = list.map(c => `<li><a href="/empresa/${c.id}"><strong>${esc(c.name)}</strong><small>${esc(c.codes)}</small></a></li>`).join('') || '<li><p>Nenhuma empresa encontrada. <a href="/empresas">Ver a lista completa</a></p></li>'; };
    input.addEventListener('input', suggest);
    input.form.addEventListener('submit', e => { e.preventDefault(); const [first] = found(); if (first) location.href = '/empresa/' + first.id; else suggest(); });
    input.form.addEventListener('keydown', e => { if (e.key === 'Escape') box.hidden = true; });
    document.addEventListener('click', e => { if (!input.form.contains(e.target)) box.hidden = true; });

    const rows = all.filter(c => c.count).sort((a, b) => Math.abs(b.net) - Math.abs(a.net)), buttons = [...document.querySelectorAll('[data-f]')];
    let side = 0, full = false;
    const draw = () => { const list = rows.filter(r => !side || Math.sign(r.net) === side), some = full ? list : list.slice(0, 10), max = Math.abs(list[0]?.net) || 1;
      $('rk').innerHTML = '<ul class="placar">' + some.map(r => `<li class="${r.net > 0 ? 'b' : r.net < 0 ? 'v' : ''}"><a href="/empresa/${r.id}"><strong>${esc(r.name)}</strong><span>${r.net > 0 ? 'Comprou' : r.net < 0 ? 'Vendeu' : 'Saldo'} R$\u00a0${money(Math.abs(r.net))}</span><small>${r.count} ${r.count > 1 ? 'operações' : 'operação'}${r.star ? ', valor em parte não informado ou em verificação' : ''}</small><i class="w${Math.max(1, Math.round(Math.abs(r.net) / max * 100))}"></i></a></li>`).join('') + '</ul>';
      $('mais').hidden = some.length === list.length; };
    buttons.forEach(b => b.addEventListener('click', () => { side = +b.dataset.f; buttons.forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); }));
    $('mais').addEventListener('click', () => { full = true; draw(); });
    draw();
  }

  // Formulaire : sujet choisi d'avance par le lien (/contato?assunto=correcao).
  const subject = $('assunto'), wanted = new URLSearchParams(location.search).get('assunto');
  if (subject && [...subject.options].some(o => o.value && o.value === wanted)) subject.value = wanted;
}


// Explorador da imprensa: filtros e exportação local, sem novas requisições.
{
  const filters=document.getElementById('press-filters'), table=document.getElementById('press-table');
  if(filters && table){
    const $=id=>document.getElementById(id), rows=[...table.tBodies[0].rows];
    const month=$('press-month'), sector=$('press-sector'), search=$('press-search'), sort=$('press-sort'), exp=$('press-export');
    const plain=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    const cell=s=>'"'+(/^[\s]*[=+@-]/.test(s)?"'":"")+s.replace(/"/g,'""')+'"';
    const value=(r,k)=>k==='volume'?Math.abs(+r.dataset.net):k==='negative'?-r.dataset.net:+r.dataset[k];
    month.value=rows[0]?.dataset.month||'';
    const draw=()=>{
      const q=plain(search.value.trim()), visible=rows.filter(r=>(!month.value||r.dataset.month===month.value)&&(!sector.value||r.dataset.sector===sector.value)&&plain(r.cells[1].textContent).includes(q));
      visible.sort((a,b)=>value(b,sort.value)-value(a,sort.value)||b.dataset.month.localeCompare(a.dataset.month)||a.cells[1].textContent.localeCompare(b.cells[1].textContent,'pt-BR'));
      const set=new Set(visible);
      for(const r of rows)r.hidden=!set.has(r);
      for(const r of visible)table.tBodies[0].append(r);
      $('press-count').textContent=visible.length.toLocaleString('pt-BR')+' registros companhia-mês. '+(!visible.length?'Nenhum dado com estes filtros.':'');
      const lines=['mes,companhia,setor,compras_brl,vendas_brl,saldo_brl,fonte',...visible.map(r=>[cell(r.dataset.month),cell(r.cells[1].textContent),cell(r.dataset.sector),r.dataset.bought,r.dataset.sold,r.dataset.net,cell(r.cells[1].querySelector('a').href)].join(','))];
      exp.href='data:text/csv;charset=utf-8,'+encodeURIComponent('\ufeff'+lines.join('\r\n')+'\r\n');
    };
    for(const input of [month,sector,search,sort])input.addEventListener(input===search?'input':'change',draw);
    filters.hidden=false;draw();
  }
}
