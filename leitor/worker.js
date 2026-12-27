/* Leitor de nota fiscal (NFC-e de Pernambuco) — Cloudflare Worker.
   Só repassa a consulta: recebe o código do QR Code, busca a página pública da SEFAZ
   e devolve ao app. Não guarda nada e não recebe a lista nem os preços. */
const APP = 'https://lucasgoncalves994.github.io';
const SEFAZ = 'https://nfce.sefaz.pe.gov.br/nfce/consulta?p=';
/* QR Code normal (5 campos) ou de contingência (8 campos) */
const FORMATOS = [
  /^\d{44}\|\d\|\d\|\d{1,6}\|[0-9A-Fa-f]{40}$/,
  /^\d{44}\|\d\|\d\|\d{1,2}\|\d{1,12}(\.\d{1,2})?\|[0-9A-Fa-f]{40,64}\|\d{1,6}\|[0-9A-Fa-f]{40}$/,
];

function responder(corpo, status, tipo){
  return new Response(corpo, { status, headers: {
    'content-type': tipo + '; charset=utf-8',
    'access-control-allow-origin': APP,
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'content-security-policy': "default-src 'none'; sandbox",
  } });
}
const erro = (msg, status) => responder(JSON.stringify({ erro: msg }), status, 'application/json');

export default {
  async fetch(pedido){
    if(pedido.method !== 'GET') return erro('Método não permitido.', 405);
    const p = new URL(pedido.url).searchParams.get('p') || '';
    if(!FORMATOS.some(f => f.test(p))) return erro('Link inválido. Use o link completo do QR Code da nota.', 400);
    let pagina;
    try{
      const r = await fetch(SEFAZ + encodeURIComponent(p), { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(20000) });
      if(!r.ok) return erro('A SEFAZ respondeu com erro (' + r.status + '). Tente de novo em alguns minutos.', 502);
      pagina = await r.text();
    }catch(e){
      return erro('Não consegui falar com a SEFAZ. Tente de novo em alguns minutos.', 502);
    }
    if(!/\(C(ó|&oacute;)digo:/i.test(pagina)) return erro('A SEFAZ não mostrou os itens dessa nota. Se ela é muito recente, tente mais tarde.', 404);
    return responder(pagina, 200, 'text/html');
  },
};
