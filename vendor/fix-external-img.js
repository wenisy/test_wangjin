// Runtime protection: 1) 防止图片被替换为外部占位图（placehold.co）；
// 2) 屏蔽常见 analytics 全局函数（gtag/ga/dataLayer/_paq/umami/mixpanel 等）；
// 3) 防止页面在运行时注册 service worker（将 register 替换为安全的 noop/resolved promise）。
(function(){
  const blockedImgHosts = ['placehold.co','placeholdit','placeholdit.prod','placehold'];
  const dataURI = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="300"><rect width="100%" height="100%" fill="%23EAD8C3"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%2378350F" font-family="-apple-system,system-ui,Segoe UI,Roboto,Helvetica,Arial,sans-serif" font-size="24">图缺</text></svg>';

  try{
    const origSrcDesc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src') || {
      set(v){this.setAttribute('src',v)},
      get(){return this.getAttribute('src')}
    };

    Object.defineProperty(HTMLImageElement.prototype,'src',{
      set(v){
        try{
          if(typeof v==='string' && /^https?:\/\//.test(v)){
            for(const d of blockedImgHosts) if(v.includes(d)){ return origSrcDesc.set.call(this,dataURI); }
          }
        }catch(e){}
        return origSrcDesc.set.call(this,v);
      },
      get(){ return origSrcDesc.get.call(this); },
      configurable:true,
      enumerable:true
    });

    const origSetAttr = Element.prototype.setAttribute;
    Element.prototype.setAttribute = function(name,value){
      try{
        if(name==='src' && typeof value==='string' && /^https?:\/\//.test(value)){
          for(const d of blockedImgHosts) if(value.includes(d)){ return origSetAttr.call(this,name,dataURI); }
        }
      }catch(e){}
      return origSetAttr.call(this,name,value);
    };
  }catch(e){/* noop */}

  // --- Block / noop common analytics globals to avoid runtime external calls ---
  try{
    const noop = function(){ if(arguments.length>0 && typeof arguments[arguments.length-1]==='function') try{ arguments[arguments.length-1](); }catch{} };
    const safeNoop = function(){ return undefined; };

    // gtag / dataLayer
    try{ window.dataLayer = window.dataLayer || []; window.gtag = window.gtag || function(){ window.dataLayer.push(arguments); }; }catch(e){}
    // ensure pushes are harmless
    try{ if(Array.isArray(window.dataLayer)){ const push = window.dataLayer.push.bind(window.dataLayer); window.dataLayer.push = function(){ try{ for(const a of arguments) if(typeof a==='function') a(); }catch{} return push.apply(null,arguments); }; } }catch(e){}

    // common analytics/noop shims
    const globals = ['gtag','ga','_paq','umami','mixpanel','Sentry','_hmt','__insp','_cio','_fs_host'];
    for(const g of globals){ try{ if(typeof window[g]==='undefined') window[g] = safeNoop; }catch(e){} }

    // dataLayer.push no-op safe fallback if still present
    try{ if(window.dataLayer && typeof window.dataLayer.push!=='function') window.dataLayer.push = function(){ return 0; }; }catch(e){}
  }catch(e){}

  // --- Prevent service worker registration at runtime ---
  try{
    if('serviceWorker' in navigator){
      try{
        const origRegister = navigator.serviceWorker.register;
        Object.defineProperty(navigator.serviceWorker,'register',{ configurable:true, enumerable:true, writable:true, value:function(){
          // return a fake resolved registration object
          return Promise.resolve({scope:'/',unregister:()=>Promise.resolve(true)});
        }});
        // also protect navigator.serviceWorker.register if code reads it directly
        try{ if(typeof origRegister==='function') navigator.serviceWorker.register = function(){ return Promise.resolve({scope:'/',unregister:()=>Promise.resolve(true)}); }; }catch(e){}
      }catch(e){}
    }
  }catch(e){}

})();

