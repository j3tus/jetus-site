(function(){if(!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.classList.add("loaded")})()

// remember the chosen theme on this device only; storage can be blocked, so never let it throw
;(function(){var d=document.documentElement,m=document.querySelector('meta[name="theme-color"]');
function paint(){if(m)m.content=d.dataset.theme==="night"?"#17130f":"#f3ece0"}
try{var t=localStorage.getItem("theme");if(t==="night"||t==="cream")d.dataset.theme=t}catch(e){}
paint();
new MutationObserver(function(){paint();try{localStorage.setItem("theme",d.dataset.theme)}catch(e){}}).observe(d,{attributes:true,attributeFilter:["data-theme"]})})();
