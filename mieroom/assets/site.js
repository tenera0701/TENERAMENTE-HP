/* ===== ミエルーム 共通スクリプト (site.js) ===== */
(function(){
  // scroll reveal
  // 14%見えたら出す。ただしスマホでは事例カードやブログの一覧が画面の何倍も長く、14%まで見えることがないので
  // いつまでも白いままだった → 画面の2割以上を占めたら出す（2026-09-25）
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){
      var vh = (e.rootBounds && e.rootBounds.height) || window.innerHeight;
      if(e.isIntersecting && (e.intersectionRatio >= .14 || e.intersectionRect.height >= vh * .2)){
        e.target.classList.add('in');
        if(e.target.classList.contains('bars')) e.target.classList.add('grown');
        if(e.target.classList.contains('roi-list')) e.target.querySelectorAll('.roi-bar').forEach(function(b){b.classList.add('grown')});
        io.unobserve(e.target);
      }
    });
  },{threshold:[0,.02,.05,.1,.14]});
  document.querySelectorAll('.reveal,.r-left,.r-right,.r-pop,.stagger,.bars,.roi-list').forEach(function(el){io.observe(el)});
})();

/* 記事の例文（.callout.rei）に、文面だけをコピーするボタンを付ける（2026-12-24）。動かなくても、例文はそのまま読める */
(function(){
  if(!navigator.clipboard) return;
  document.querySelectorAll('.callout.rei').forEach(function(box){
    var b=document.createElement('button');
    b.type='button'; b.className='rei-copy'; b.textContent='この例文をコピー';
    b.addEventListener('click',function(){
      var t=[].map.call(box.querySelectorAll('p'),function(p){return p.innerText.trim()}).join('\n\n');
      navigator.clipboard.writeText(t).then(function(){b.textContent='コピーしました';b.classList.add('done')},function(){b.textContent='コピーできませんでした'});
      setTimeout(function(){b.textContent='この例文をコピー';b.classList.remove('done')},2200);
    });
    box.appendChild(b);
  });
})();
