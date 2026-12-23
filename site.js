// Só no site: instalar como aplicativo e avisar quando sai versão nova
(() => {
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => 0));
  const est = document.createElement('style'); est.textContent = '#nova{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:30;display:flex;gap:12px;align-items:center;padding:10px 12px 10px 16px;border-radius:12px;background:#171a21;border:1px solid rgba(255,195,90,.5);color:#fff;font:15px/1.3 Barlow,system-ui,sans-serif;box-shadow:0 14px 40px rgba(0,0,0,.6);max-width:calc(100vw - 24px);box-sizing:border-box}#nova button{white-space:nowrap}';
  document.head.appendChild(est);
  let pede = null; const casa = document.getElementById('contaBt').parentNode, inst = document.createElement('button'); inst.className = 'lnk'; inst.type = 'button'; inst.textContent = 'Instalar como aplicativo'; inst.hidden = true; casa.appendChild(inst);
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pede = e; inst.hidden = false; });
  addEventListener('appinstalled', () => { inst.hidden = true; });
  inst.onclick = async () => { if (!pede) return; pede.prompt(); await pede.userChoice.catch(() => 0); pede = null; inst.hidden = true; };
  let visto = null;
  async function olha() { try { const r = await fetch('versao.json?' + Date.now(), { cache: 'no-store' }); if (!r.ok) return; const v = (await r.json()).v; if (v === window.R43_SITE || v === visto) return; visto = v;
    const velho = document.getElementById('nova'); if (velho) velho.remove(); const d = document.createElement('div'); d.id = 'nova'; d.setAttribute('role', 'status'); d.append('Saiu uma versão nova do jogo.');
    const b = document.createElement('button'); b.className = 'btn pri'; b.textContent = 'Atualizar'; b.onclick = () => { document.dispatchEvent(new Event('r43-guarda')); setTimeout(() => location.reload(), 1200); b.disabled = true; b.textContent = 'Um instante…'; };
    const x = document.createElement('button'); x.className = 'btn'; x.textContent = 'Depois'; x.onclick = () => d.remove(); d.append(b, x); document.body.appendChild(d); } catch (e) { /* sem internet */ } }
  setTimeout(olha, 20000); setInterval(olha, 600000); document.addEventListener('visibilitychange', () => { if (!document.hidden) olha(); });
})();
