export const R46_CONTRACT=Object.freeze({keyboardFocus:true,touchTargetMin:44,reducedMotion:true,safeAreaInsets:true,horizontalOverflow:false,chapterNavigation:"collapsed-until-invoked"});
export const R46_CSS=`
html{scroll-padding-top:24px}body{overflow-x:hidden}button,a,[role="button"],[role="tab"]{touch-action:manipulation}
:where(button,a,[role="button"],[role="tab"],input,select,textarea):focus-visible{outline:3px solid #a9f278!important;outline-offset:4px!important}
@media(max-width:760px){body{overflow-x:hidden!important}.page,.page .section{max-width:100vw!important}.page .section{min-height:100svh!important;min-height:100dvh!important}.page .section button,.r43-agency-index button,.r43-saas-tabs button,.r43-scene-control button{min-height:44px!important}.r43-agency-index{max-width:calc(100vw - 28px)!important}.r43-saas-shell{max-width:calc(100vw - 24px)!important}.r43-saas-preview{min-width:0!important}}
@supports(padding:max(0px)){body{padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right)}}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}

/* R50: the chapter navigator is a compact control until explicitly opened.
   This prevents a permanent desktop side panel or mobile bottom pill from
   covering the authored story/product surface. */
.r14-story-rail.r46-compact{
 box-sizing:border-box!important;display:flex!important;flex-direction:column-reverse!important;
 align-items:stretch!important;justify-content:flex-start!important;gap:8px!important;
 width:48px!important;height:48px!important;max-height:none!important;padding:2px!important;
 background:transparent!important;border:0!important;box-shadow:none!important;
 backdrop-filter:none!important;-webkit-backdrop-filter:none!important;
}
.r14-story-rail.r46-compact .r14-rail-track{display:none!important}
.r14-story-rail.r46-compact .r14-rail-chapters{display:none!important}
.r14-story-rail.r46-compact .r46-chapter-toggle{
 appearance:none!important;display:flex!important;align-items:center!important;justify-content:center!important;
 box-sizing:border-box!important;width:44px!important;min-width:44px!important;height:44px!important;min-height:44px!important;
 margin:0!important;padding:0!important;border:1px solid #ffffff55!important;border-radius:50%!important;
 background:#15251f!important;color:#f5f7ed!important;box-shadow:0 8px 28px #0004!important;
 font:800 10px/1 ui-monospace,monospace!important;letter-spacing:.04em!important;cursor:pointer!important;
}
.r14-story-rail.r46-compact.r46-expanded{
 width:min(248px,calc(100vw - 24px))!important;height:auto!important;max-height:min(75vh,680px)!important;
 padding:10px!important;border-radius:16px!important;gap:8px!important;
 background:rgba(18,22,23,.97)!important;color:#faf8f2!important;
 border:1px solid #ffffff35!important;box-shadow:0 14px 42px #0005!important;
 backdrop-filter:blur(18px)!important;-webkit-backdrop-filter:blur(18px)!important;
}
.r14-story-rail.r46-compact.r46-expanded .r14-rail-chapters{
 display:grid!important;grid-template-columns:1fr!important;gap:4px!important;
 width:100%!important;max-width:none!important;max-height:min(60vh,520px)!important;
 overflow-x:hidden!important;overflow-y:auto!important;scrollbar-width:thin!important;
}
.r14-story-rail.r46-compact.r46-expanded .r14-rail-chapters button{
 box-sizing:border-box!important;width:100%!important;max-width:none!important;min-height:44px!important;
 justify-content:flex-start!important;padding:10px 12px!important;border-radius:9px!important;
 color:inherit!important;opacity:.82!important;
}
.r14-story-rail.r46-compact.r46-expanded .r14-rail-chapters .r14-rail-label{
 display:inline!important;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;
}
.r14-story-rail.r46-compact.r46-expanded .r14-rail-chapters button[aria-current="step"]{
 background:#ffffff20!important;opacity:1!important;
}
body[data-motion-template="saas"] .r14-story-rail.r46-compact .r46-chapter-toggle,
body[data-motion-template="editorial"] .r14-story-rail.r46-compact .r46-chapter-toggle,
body[data-motion-template="architecture"] .r14-story-rail.r46-compact .r46-chapter-toggle,
body[data-motion-template="fashion"] .r14-story-rail.r46-compact .r46-chapter-toggle{
 background:#f4f6ef!important;color:#1b2520!important;border-color:#43504755!important;
}
@media(max-width:760px){
 .r14-story-rail.r46-compact{
  left:auto!important;right:12px!important;top:auto!important;
  bottom:calc(12px + env(safe-area-inset-bottom,0px))!important;
  transform:none!important;
 }
 .r14-story-rail.r46-compact.r46-expanded{
  width:min(248px,calc(100vw - 24px))!important;
 }
}
`;
export const R46_EXPORT_NAV_RUNTIME=String.raw`(function(){
 const init=()=>{
  const nav=document.querySelector('.r14-story-rail');
  if(!nav||nav.dataset.r46CompactReady==='true')return;
  const list=nav.querySelector('.r14-rail-chapters');
  if(!list)return;
  nav.classList.add('r46-compact');
  list.id='r46-chapter-list';
  const toggle=document.createElement('button');
  toggle.type='button';toggle.className='r46-chapter-toggle';
  toggle.setAttribute('aria-controls',list.id);
  toggle.setAttribute('aria-expanded','false');
  toggle.setAttribute('aria-label','Open chapter navigation');
  toggle.title='Chapters';toggle.textContent='CH';
  const activeNumber=()=>list.querySelector('button[aria-current="step"] .r14-rail-num')?.textContent?.trim()||'CH';
  const close=()=>{
   nav.classList.remove('r46-expanded');
   toggle.setAttribute('aria-expanded','false');
   toggle.setAttribute('aria-label','Open chapter navigation');
   toggle.textContent=activeNumber();
  };
  const open=()=>{
   nav.classList.add('r46-expanded');
   toggle.setAttribute('aria-expanded','true');
   toggle.setAttribute('aria-label','Close chapter navigation');
   toggle.textContent='×';
  };
  toggle.addEventListener('click',()=>nav.classList.contains('r46-expanded')?close():open());
  list.addEventListener('click',event=>{if(event.target.closest('button'))close()});
  document.addEventListener('click',event=>{if(!nav.contains(event.target))close()});
  document.addEventListener('keydown',event=>{if(event.key==='Escape')close()});
  nav.insertBefore(toggle,nav.firstChild);
  nav.dataset.r46CompactReady='true';
  new MutationObserver(()=>{if(!nav.classList.contains('r46-expanded'))toggle.textContent=activeNumber()})
   .observe(list,{subtree:true,attributes:true,attributeFilter:['aria-current']});
  toggle.textContent=activeNumber();
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
 else init();
 new MutationObserver(init).observe(document.documentElement,{childList:true,subtree:true});
})();`;
export function applyR46ResponsiveAccessibility(html){
 if(typeof html!=='string'||!html.includes('</head>')||!html.includes('</body>'))throw Error('R46 requires complete editor HTML');
 if(html.includes('id="r46-responsive-accessibility-css"'))throw Error('R46 duplicate injection');
 if(!html.includes('function exportDocument('))throw Error('R46 exportDocument hook missing');
 const hook=`;(function(){const previous=exportDocument;exportDocument=function(){const result=previous();if(!result||!result.includes('</head>')||!result.includes('</body>'))return result;const css=document.getElementById('r46-responsive-accessibility-css').textContent;let output=result.replace('</head>','<style id="r46-export-accessibility">'+css+'</style></head>');const runtime='<script id="r46-export-chapter-nav">'+${JSON.stringify(R46_EXPORT_NAV_RUNTIME)}+'<'+'/script>';return output.replace('</body>',runtime+'</body>')}})();`;
 const apiAnchor='window.MotionStudioUnified={undo:';
 if(!html.includes(apiAnchor))throw Error('R46 public API insertion anchor missing');
 return html.replace(apiAnchor,hook+apiAnchor).replace('</head>','<style id="r46-responsive-accessibility-css">'+R46_CSS+'</style></head>');
}
