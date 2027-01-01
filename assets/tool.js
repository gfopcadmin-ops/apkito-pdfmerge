(function(){
  const L = CFG.labels || {};
  const m = boot();
  m.innerHTML = `<div class="card">
    <div class="drop" id="drop"><b>📄 ＋ 📄 ${esc(L.add||'')}</b>${esc(L.hint||'')}</div>
    <div class="filelist" id="list"></div>
  </div>
  <div class="card">
    <button class="btn grad" id="gen">${esc(L.merge||'')}</button>
    <div class="result" style="margin-top:12px"><div class="lbl">${esc(L.resultPdf||'')}</div><div class="big" id="big" style="font-size:24px">—</div><div class="sub" id="sub"></div></div>
    <button class="btn grad" id="dl" disabled style="margin-top:10px">${esc(T('download'))} PDF</button>
    <div class="err" id="err"></div>
  </div>`;
  let files = [], outBlob = null;
  function renderList(){
    $('#list').innerHTML = files.map((f,i)=>`<div class="fileitem"><span style="font-size:18px">📄</span><span class="n">${esc(f.name)}</span><span class="badge">${f.pages} ${esc(L.pagesShort||'p')}</span><button class="x" data-i="${i}">✕</button></div>`).join('');
    $$('#list .x').forEach(b => b.onclick = function(){ files.splice(+b.dataset.i,1); outBlob=null; $('#dl').disabled=true; renderList(); });
  }
  async function addFiles(raw){
    const { PDFDocument } = PDFLib; const err = $('#err'); err.style.display = 'none';
    for(const f of raw){
      try{ const buf = await f.arrayBuffer(); const doc = await PDFDocument.load(buf, {ignoreEncryption:true}); files.push({name:f.name, bytes:buf, pages:doc.getPageCount(), size:f.size}); }
      catch(e){ err.style.display='block'; err.textContent = f.name + ': ' + (L.badPdf||'') + ' ' + (e.message||e); }
    }
    renderList(); if(files.length) merge();
  }
  async function merge(){
    const err = $('#err'); err.style.display = 'none';
    try{
      const { PDFDocument } = PDFLib; const out = await PDFDocument.create(); let total = 0;
      for(const f of files){ const src = await PDFDocument.load(f.bytes, {ignoreEncryption:true}); const pages = await out.copyPages(src, src.getPageIndices()); pages.forEach(p => { out.addPage(p); total++; }); }
      const outBytes = await out.save(); outBlob = new Blob([outBytes], {type:'application/pdf'});
      $('#big').textContent = total + ' ' + (L.pages||'');
      $('#sub').textContent = files.length + ' ' + (L.files||'') + ' · ' + bytes(outBlob.size);
      $('#dl').disabled = false;
    }catch(e){ outBlob=null; err.style.display='block'; err.textContent = (T('err')) + ': ' + (e.message||e); $('#dl').disabled = true; }
  }
  $('#drop').onclick = function(){ pickFiles('application/pdf', true).then(function(fs){ if(fs.length) addFiles(fs); }); };
  $('#gen').onclick = function(){ if(!files.length){ toast(T('err')); return; } merge(); };
  $('#dl').onclick = function(){ if(outBlob) saveBlob(outBlob, 'documento-unido.pdf'); };
  if(isDemo()){
    (async function(){
      try{
        const { PDFDocument, StandardFonts, rgb } = PDFLib;
        const d1 = await PDFDocument.create(); const f1 = await d1.embedFont(StandardFonts.HelveticaBold);
        for(let i=1;i<=2;i++){ const p = d1.addPage([420, 595]); p.drawText('APK - Documento ' + i, {x:60, y:500, size:22, font:f1, color:rgb(.15,.2,.45)}); p.drawText('Pagina ' + i, {x:60, y:470, size:12, font:f1, color:rgb(.4,.45,.55)}); }
        const d2 = await PDFDocument.create(); const f2 = await d2.embedFont(StandardFonts.HelveticaBold);
        const p2 = d2.addPage([420, 595]); p2.drawText('Anexo - Documento 3', {x:60, y:500, size:22, font:f2, color:rgb(.15,.2,.45)});
        const b1 = await d1.save(), b2 = await d2.save();
        await addFiles([new File([b1], 'contrato.pdf', {type:'application/pdf'}), new File([b2], 'anexo.pdf', {type:'application/pdf'})]);
      }catch(e){ $('#err').style.display='block'; $('#err').textContent = String(e.message||e); }
    })();
  }
})();
