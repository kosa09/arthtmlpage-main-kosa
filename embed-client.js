(() => {
  const embedded = window.parent !== window;
  const channel = 'artmug-embed-v1';
  const lightbox = document.getElementById('lightbox');
  const image = document.getElementById('lightboxImg');
  const close = document.getElementById('lightboxClose');

    let zoom=1;
    const zoomHint=document.createElement('p');zoomHint.textContent='마우스 스크롤로 이미지 크기를 조절할 수 있습니다';
    zoomHint.style.cssText='position:absolute;top:16px;left:50%;transform:translateX(-50%);color:white;font:13px sans-serif;text-align:center;z-index:3;pointer-events:none';
    if(matchMedia('(hover:hover) and (pointer:fine)').matches)lightbox.append(zoomHint);
    lightbox.addEventListener('wheel',event=>{if(!matchMedia('(hover:hover) and (pointer:fine)').matches)return;event.preventDefault();zoom=Math.max(.5,Math.min(4,zoom*Math.exp(-event.deltaY*.0015)));image.style.transform='scale('+zoom+')';},{passive:false});

  let parentOrigin = null, bridge = false, navOffset = 0;
  let fullHeight = false;
  try { parentOrigin = new URL(document.referrer).origin; } catch (_) {}
  function post(type, data = {}) {
    if (embedded && parentOrigin) window.parent.postMessage({channel,type,...data},parentOrigin);
  }
  function observeContentHeight() {
    const body = document.body;
    let lastHeight = 0;
    new ResizeObserver(() => {
      // Measure the body box so an expanded iframe cannot impose a minimum height.
      const bottomMargin = parseFloat(getComputedStyle(body).marginBottom) || 0;
      const height = Math.ceil(body.getBoundingClientRect().bottom + window.scrollY + bottomMargin);
      if (height > 0 && height !== lastHeight) {
        lastHeight = height;
        post('content-height', {height});
      }
    }).observe(body, {box:'border-box'});
  }
  window.addEventListener('message',event=>{
    if(event.source !== window.parent || !parentOrigin || event.origin !== parentOrigin || event.data?.channel !== channel) return;
    if(event.data.type === 'context'){window.artmugContext=event.data;window.dispatchEvent(new CustomEvent('artmug-context'));}
    if(event.data.type === 'viewport' && Number.isFinite(event.data.top)) {
      if (event.data.fullHeight === true && !fullHeight) {
        fullHeight = true;
        observeContentHeight();
      }
      window.artmugViewport=event.data;
      window.dispatchEvent(new Event('artmug-viewport'));
      bridge = true;
      // Sticky positioning accounts for the banner's natural height.
      const nav = document.getElementById('topnav');
      navOffset = Math.max(0, Math.min(event.data.top, window.innerHeight - nav.offsetHeight));
      document.documentElement.style.setProperty('--embed-nav-offset',navOffset + 'px');
    }
  });
  window.openPortfolioVideo=function(id){if(!/^[\w-]{11}$/.test(id))return;if(embedded&&bridge){post('video-open',{id});return;}const dialog=window.openVideoDialog(id);if(embedded&&dialog?.requestFullscreen)dialog.requestFullscreen().catch(()=>{});};
  window.openPortfolioImage = function(src,alt='포트폴리오') {
    if(embedded && bridge) {post('lightbox-open',{src,alt});return;}
    zoom=1;image.style.transform='';image.src=src;image.alt=alt;
    lightbox.classList.add('open');
    close.focus({preventScroll:true});
    // 연결 스크립트가 없는 이전 iframe에서도 사용자 클릭으로 전체화면을 시도합니다.
    if(embedded && lightbox.requestFullscreen) lightbox.requestFullscreen().catch(()=>{
      // 브라우저가 전체화면을 허용하지 않으면 이미지 자체를 별도 탭에서 볼 수 있습니다.
      document.getElementById('lightboxOriginal').hidden=false;
    });
  };
  function closeImage() {
    lightbox.classList.remove('open');
    if(document.fullscreenElement === lightbox) document.exitFullscreen().catch(()=>{});
    post('lightbox-close');
  }
  close.addEventListener('click',closeImage);
  lightbox.addEventListener('click',event=>{if(event.target===lightbox)closeImage();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape')closeImage();});
  document.addEventListener('fullscreenchange',()=>{
    if(embedded && !document.fullscreenElement)lightbox.classList.remove('open');
  });
  document.getElementById('lightboxOriginal').addEventListener('click',event=>{
    event.currentTarget.href=image.src;
  });
  document.querySelectorAll('.topnav a[href^="#"], .nav-mobile-menu a[href^="#"]').forEach(link=>{
    link.addEventListener('click',event=>{
      const target=document.querySelector(link.getAttribute('href'));
      if(!target)return;
      event.preventDefault();
      const header=target.querySelector('.main-acc-header');
      if(header && !header.classList.contains('open'))header.click();
      const top = target.getBoundingClientRect().top + window.scrollY;
      if (fullHeight) {
        post('navigate', {top});
        return;
      }
      post('align');
      window.scrollTo({top:Math.max(0,top-70),behavior:'smooth'});
    });
  });
  if(embedded) {
    document.documentElement.classList.add('is-embedded');
    post('ready');
  }
  // 콘솔의 페이지 연결 검증: API 키 등 공개 SDK 설정만 응답합니다.
  window.addEventListener('message',event=>{
    if(event.source !== window.parent || window.parent === window || event.data?.type !== 'ARTMUG_CONFIG_REQUEST' || typeof event.data.nonce !== 'string')return;
    if(event.origin === 'null')return;
    const config=typeof firebaseConfig === 'object' ? firebaseConfig : {};
    event.source.postMessage({type:'ARTMUG_CONFIG_RESPONSE',nonce:event.data.nonce,config:{
      apiKey:config.apiKey || '',projectId:config.projectId || '',appId:config.appId || '',databaseURL:config.databaseURL || ''
    },name:typeof mainPageConfig === 'object' ? mainPageConfig.name : document.title,url:location.origin+location.pathname},event.origin);
  });
})();
