(function(){
  const links={linkedin:'https://www.linkedin.com/in/g%C3%B6rkem-h-739542444/',github:'https://github.com/gorkemhc'};
  document.querySelectorAll('[data-profile-placeholder]').forEach(card=>{
    const key=card.dataset.profilePlaceholder;
    if(links[key]){card.href=links[key];card.classList.remove('is-placeholder');card.target='_blank';card.rel='noopener';card.querySelector('small').textContent='Profili aç';}
    else card.addEventListener('click',event=>{event.preventDefault();window.showSiteToast?.('Bu profil bağlantısı henüz eklenmedi.','error');});
  });
})();
