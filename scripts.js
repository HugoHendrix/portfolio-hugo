// MENU MOBILE
const toggle = document.querySelector('.menu-toggle');

function setMenu(open) {
    document.body.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', open);
}

toggle.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
document.querySelectorAll('.nav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

// EVENTO DE CLIQUE NO WHATSAPP
// O destino real ja esta no href do HTML, entao a chamada funciona sem JavaScript.
// Este evento so registra o clique para o GTM medir a conversao.
document.querySelectorAll('.whatsappLink').forEach(link => {
    link.addEventListener('click', () => {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({
            event: 'clique_whatsapp',
            link_text: (link.getAttribute('aria-label') || link.textContent).trim(),
            link_url: link.href
        });
    });
});

// ANO DO RODAPÉ
document.getElementById('ano').textContent = new Date().getFullYear();
