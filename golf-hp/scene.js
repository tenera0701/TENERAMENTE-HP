/* golf-hp の最初の3D：夜のパー3（165ヤード）。
   GolfScene.create(canvas, {mobile}) が { set(p), render(t), resize(), info(p) } を返す。
   p は 0〜1。0＝打つ前、0.72＝グリーンに落ちる、0.93＝カップに入る。長さの単位はヤード。 */
(function () {
  var T = window.THREE; if (!T) return;
  var PIN = { x: 0, z: -152 }, LAND = -143, P_HIT = .055, P_LAND = .70, P_CUP = .90, BR = .0234;
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); }, mix = function (a, b, t) { return a + (b - a) * t; };
  var sst = function (a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

  /* 地形の高さ。水面は 0 */
  function n2(x, z) { return Math.sin(x * .071 + z * .043) * .5 + Math.sin(x * .031 - z * .083 + 1.7) * .5; }
  function H(x, z) {
    var tee = 1 - sst(.35, z < 0 ? 8.5 : 26, Math.hypot(x * (z < 0 ? .22 : .55), z < 0 ? z : z * .28)), gr = 1 - sst(19, 38, Math.hypot(x * .86, z + 153));
    var side = sst(38, 104, Math.abs(x + 10 * Math.sin(z * .024))), back = sst(-176, -236, -(-z)) || 0;
    back = 1 - sst(-236, -176, z); var front = sst(10, 46, z);
    var y = -2 + tee * 5 + gr * 4.3 + side * (9 + n2(x, z) * 5) + back * (7 + n2(z, x) * 4) + front * 6;
    y += gr * n2(x * 1.6, z * 1.6) * .22;
    [[-20.5, -147, 7.4, 5], [19, -160, 8, 5.4]].forEach(function (b) { var d = Math.hypot((x - b[0]) / b[2], (z - b[1]) / b[3]); y -= (1 - sst(.55, 1.08, d)) * .95; });
    return Math.min(y, 40);
  }
  var TEE_Y = H(0, 0), BALL0 = TEE_Y + .062, CUP_Y = H(PIN.x, PIN.z);

  /* 球の位置。飛んでいるあいだは、上りより下りが急な形（空気の抵抗） */
  function ballAt(p, o) {
    if (p <= P_HIT) return o.set(0, BALL0, 0);
    if (p < P_LAND) {
      var s = (p - P_HIT) / (P_LAND - P_HIT); s = 1 - Math.pow(1 - s, 1.18);
      var y0 = BALL0, y1 = H(0, LAND) + BR, a = Math.pow(s, 1.32);
      return o.set(-7.5 * Math.sin(Math.PI * Math.pow(s, 1.1)) * (1 - s * .25), mix(y0, y1, s) + 29 * 4 * a * (1 - a) * (1 - .06 * s), LAND * s);
    }
    var q = clamp((p - P_LAND) / (P_CUP - P_LAND), 0, 1), z, h = 0;
    if (q < .24) { var u = q / .24; z = mix(LAND, LAND - 4.1, u); h = 1.05 * 4 * u * (1 - u); }
    else if (q < .38) { u = (q - .24) / .14; z = mix(LAND - 4.1, LAND - 5.7, u); h = .24 * 4 * u * (1 - u); }
    else { u = (q - .38) / .62; u = 1 - Math.pow(1 - u, 1.7); z = mix(LAND - 5.7, PIN.z, u); }
    var k = clamp((z - LAND) / (PIN.z - LAND), 0, 1), x = .62 * Math.sin(k * Math.PI) * (1 - k * .3);
    var r = q < 1 ? 1 : 1; o.set(x, H(x, z) + BR * 1.6 * r + h, z);
    if (p > P_CUP) o.y -= sst(P_CUP, P_CUP + .016, p) * .034;
    return o;
  }

  var FIN = 'vec3 fin(vec3 c){c=max(c,0.);c=1.-exp(-c*1.35);float l=dot(c,vec3(.25,.65,.10));c=max(mix(vec3(l),c,1.22),0.);return pow(c,vec3(.4545));}';
  var NOISE = FIN + 'float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}' +
    'float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}' +
    'float fb(vec2 p){return ns(p)*.5+ns(p*2.07+7.1)*.27+ns(p*4.3+3.3)*.15+ns(p*9.1)*.08;}';
  /* 夜空。水面の映り込みにも同じ物を使う */
  var SKY = 'vec3 sky(vec3 d){float h=max(d.y,0.);vec3 c=mix(vec3(.013,.046,.047),vec3(.0032,.0115,.0175),smoothstep(0.,.26,h));c=mix(c,vec3(.0012,.0045,.0080),smoothstep(.2,.7,h));' +
    'c+=vec3(.026,.082,.046)*exp(-h*12.)*exp(-pow((d.x)*2.1,2.))*step(d.z,0.);return c;}';
  var FOGC = 'vec3(.0075,.0270,.0285)';

  /* 照明塔：位置と、照らす先 */
  var POLES = [[-58, 25, -128, 0, -150], [60, 26, -134, 0, -152], [-46, 25, -186, -4, -154], [50, 25, -190, 6, -152], [-44, 23, -14, 0, 0], [40, 23, 18, 0, -4]];

  function create(cv, opt) {
    var mob = !!opt.mobile, R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    R.outputEncoding = T.LinearEncoding; R.setClearColor(0x020709, 1);
    var S = new T.Scene(), C = new T.PerspectiveCamera(32, 1.6, .03, 900), U = { t: { value: 0 }, ball: { value: new T.Vector3(0, BALL0, 0) }, bs: { value: 1 }, near: { value: 1 }, dive: { value: 0 } };
    var GL3 = R.capabilities.isWebGL2;

    /* 空 */
    var sky = new T.Mesh(new T.SphereGeometry(700, 32, 18), new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, uniforms: { t: U.t },
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: NOISE + SKY + 'varying vec3 d;uniform float t;void main(){vec3 n=normalize(d);vec3 c=sky(n);vec2 q=vec2(atan(n.x,-n.z)*60.,n.y*70.);vec2 i=floor(q);float r=hs(i);vec2 f=fract(q)-.5-(vec2(hs(i+3.),hs(i+9.))-.5)*.6;' +
        'c+=step(.93,r)*smoothstep(.11,.0,length(f))*(.35+.65*hs(i+5.))*smoothstep(.05,.3,n.y)*vec3(.7,.86,.95)*(.75+.25*sin(t*1.3+r*90.));c+=vec3(.008,.020,.021)*fb(n.xy*vec2(3.,9.)+t*.004)*smoothstep(.5,.0,n.y);gl_FragColor=vec4(fin(c),1.);}'
    })); S.add(sky);

    /* 地面 */
    var seg = mob ? 150 : 230, g = new T.PlaneGeometry(1, 1, seg, seg), P = g.attributes.position, warp = function (u) { return Math.sign(u) * Math.pow(Math.abs(u), 1.35); };
    for (var i = 0; i < P.count; i++) { var x = warp(P.getX(i) * 2) * 190, z = -92 + warp(P.getY(i) * 2) * 190; P.setXYZ(i, x, H(x, z) - (Math.abs(x) < 13.5 && z > -13.5 && z < 9.5 ? 1.2 : 0), z); }
    g.computeVertexNormals();
    var ground = new T.Mesh(g, new T.ShaderMaterial({
      side: T.DoubleSide, uniforms: U,
      vertexShader: 'varying vec3 w,n;void main(){w=position;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: NOISE + 'varying vec3 w,n;uniform vec3 ball;uniform float bs,t;' +
        'float pool(vec2 c,float r){vec2 d=(w.xz-c)/r;return exp(-dot(d,d));}' +
        'void main(){vec3 N=normalize(n);if(N.y<0.)N=-N;float dist=length(cameraPosition-w);' +
        'float dg=length(vec2(w.x*.92,(w.z+153.)*1.08));float edge=(fb(w.xz*.22)-.5)*2.2;float gr=1.-smoothstep(14.2,14.8,dg+edge*.5);float fr=1.-smoothstep(17.,18.2,dg+edge);' +
        'float te=(1.-smoothstep(4.6,5.,abs(w.x)))*(1.-smoothstep(6.,6.4,abs(w.z-4.)));' +
        'float d1=length((w.xz-vec2(-20.5,-147.))/vec2(7.4,5.)),d2=length((w.xz-vec2(19.,-160.))/vec2(8.,5.4));float sa=1.-smoothstep(.86,.93,min(d1,d2)+edge*.05);' +
        'float f1=ns(w.xz*vec2(26.,9.)),f3=fb(w.xz*1.7);float fine=exp(-dist*.05);' +
        'vec3 ro=mix(vec3(.010,.042,.012),vec3(.030,.100,.020),f3)*(.6+.8*mix(.5,f1,fine));' +
        'vec3 fw=mix(vec3(.030,.120,.022),vec3(.044,.165,.028),step(.5,fract(w.x*.145)))*(.82+.36*mix(.5,f1,fine));' +
        'float st=step(.5,fract((w.x+w.z)*.19)),su=step(.5,fract((w.x-w.z)*.19));vec3 gn=mix(vec3(.040,.190,.026),vec3(.066,.270,.036),st*.6+su*.4);float cd=length(w.xz-vec2(0.,-152.));gn*=.86+.10*(fb(w.xz*3.)-.5)+.22*(f1-.5)*fine*smoothstep(1.,4.,cd)+.12*fb(w.xz*14.);gn*=mix(1.,.62+.75*fb(w.xz*60.),exp(-dist*.55));gn*=1.-.55*exp(-dist*1.1)*smoothstep(1.25,.5,cd);' +
        'vec3 a=mix(ro,fw,max(fr,te));a=mix(a,gn,gr);vec3 sand=vec3(.62,.60,.50)*(.82+.24*ns(w.xz*7.)+.1*sin((w.x+w.z*.6)*9.)*fine);a=mix(a,sand,sa);a*=mix(.35,1.,smoothstep(1.,5.,length(w.xz)));' +
        'a=mix(a,vec3(.03,.035,.025),(1.-smoothstep(.02,.35,w.y))*step(w.y,.6));' +
        'float L=pool(vec2(0.,-152.),22.)*1.12+pool(vec2(-26.,-140.),26.)*.5+pool(vec2(26.,-164.),26.)*.5+pool(vec2(0.,1.),13.)*1.0+pool(vec2(0.,-150.),70.)*.20;' +
        'vec3 l1=normalize(vec3(-.55,.55,.35)),l2=normalize(vec3(.6,.5,-.45));float df=max(dot(N,l1),0.)*.62+max(dot(N,l2),0.)*.52;' +
        'vec3 c=a*(L*df*vec3(1.75,1.72,1.5)+vec3(.035,.075,.085)+max(N.y,0.)*.03);' +
        'float hb=max(ball.y-w.y,0.);float rs=.030*bs+hb*.05;float sd=exp(-pow(length(w.xz-ball.xz-vec2(hb*.1,-hb*.06))/rs,2.)*1.1);c*=1.-sd*.72*exp(-hb*.10);' +
        'float cp=length(w.xz-vec2(' + PIN.x.toFixed(1) + ',' + PIN.z.toFixed(1) + '));c=mix(c,vec3(0.),1.-smoothstep(.056,.0585,cp));c+=vec3(.55)*smoothstep(.0045,.0,abs(cp-.0605))*.5;' +
        'float fg=1.-exp(-dist*.0052);fg=clamp(fg+.25*exp(-max(w.y,0.)*.35)*smoothstep(30.,160.,dist),0.,1.);c=mix(c,' + FOGC + '*(.5+.7*smoothstep(-20.,-150.,w.z)),fg*.86);' +
        'gl_FragColor=vec4(fin(c),1.);}'
    })); S.add(ground);
    var g2 = new T.PlaneGeometry(1, 1, 110, 100), P2 = g2.attributes.position; for (i = 0; i < P2.count; i++) { x = warp(P2.getX(i) * 2) * 17; z = -2 + warp(P2.getY(i) * 2) * 15; P2.setXYZ(i, x, H(x, z), z); } g2.computeVertexNormals(); S.add(new T.Mesh(g2, ground.material));

    /* 池 */
    var lp = POLES.slice(0, 4).map(function (p) { return 'vec3(' + p[0].toFixed(1) + ',' + p[1].toFixed(1) + ',' + p[2].toFixed(1) + ')'; });
    var water = new T.Mesh(new T.PlaneGeometry(330, 300, 1, 1), new T.ShaderMaterial({
      uniforms: U, vertexShader: 'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
      fragmentShader: NOISE + SKY + 'varying vec3 w;uniform float t;void main(){vec3 V=normalize(w-cameraPosition);float dist=length(w-cameraPosition);float k=exp(-dist*.012);' +
        'vec2 q=w.xz*vec2(.55,1.5);vec2 e=vec2(.06,0.);float a=fb(q*.55+vec2(t*.09,t*.16)),b=fb(q*.55+e+vec2(t*.09,t*.16)),c0=fb(q*.55+e.yx+vec2(t*.09,t*.16));' +
        'vec3 N=normalize(vec3((a-b)*mix(1.1,2.6,k),1.,(a-c0)*mix(1.6,3.4,k)));vec3 r=reflect(V,N);r.y=abs(r.y);' +
        'vec3 c=sky(r)*.75;float tl=.115+.03*fb(vec2(r.x*14.,3.));c=mix(c,vec3(.004,.014,.013),1.-smoothstep(tl-.02,tl+.012,r.y));' +
        'vec3 pg=vec3(0.,2.4,-150.)-w;float gx=(r.x/max(-r.z,.02))*(-pg.z)-pg.x;float gy=r.y/max(-r.z,.02)*(-pg.z);c+=vec3(.10,.34,.07)*exp(-gx*gx/520.)*exp(-pow((gy-2.6)/2.1,2.))*step(r.z,0.)*step(-150.,w.z)*1.25;' +
        [0, 1, 2, 3].map(function (i) { return '{vec3 l=normalize(' + lp[i] + '-w);float s=max(dot(r,l),0.);c+=vec3(1.,.98,.86)*(pow(s,900.)*3.2+pow(s,90.)*.16);}'; }).join('') +
        'float F=.35+.65*pow(1.-max(dot(-V,N),0.),3.);c*=F;float fg=1.-exp(-dist*.0050);c=mix(c,' + FOGC + '*.8,fg*.62);gl_FragColor=vec4(fin(c),1.);}'
    })); water.rotation.x = -Math.PI / 2; water.position.set(0, 0, -100); S.add(water);

    /* 林：3枚重ねの影 */
    function trees(seed) {
      var W = 2048, Hh = 512, c = document.createElement('canvas'); c.width = W; c.height = Hh; var x = c.getContext('2d'), r = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; x.fillStyle = '#fff';
      for (var i = 0; i < 150; i++) {
        var px = r() * W, h = Hh * (.38 + r() * .38), con = r() < .55;
        for (var o = -1; o <= 1; o++) { var X = px + o * W; if (X < -160 || X > W + 160) continue;
          if (con) { var w = h * (.15 + r() * .05); x.beginPath(); x.moveTo(X, Hh - h); var st = 13; for (var s = 1; s <= st; s++) { var yy = Hh - h + h * s / st, ww = w * Math.pow(s / st, .8); x.lineTo(X + ww * (1 + r() * .16), yy); x.lineTo(X + ww * .62, yy - 2); } x.lineTo(X, Hh); for (s = st; s >= 1; s--) { yy = Hh - h + h * s / st; ww = w * Math.pow(s / st, .8); x.lineTo(X - ww * .62, yy - 2); x.lineTo(X - ww * (1 + r() * .16), yy); } x.fill(); }
          else { x.beginPath(); x.ellipse(X, Hh - h * .34, h * .24, h * .46, 0, 0, 7); x.fill(); for (var b = 0; b < 46; b++) { var an = r() * 6.28, rr = Math.sqrt(r()) * h * .21; x.beginPath(); x.arc(X + Math.cos(an) * rr, Hh - h * .68 + Math.sin(an) * rr * .82, h * (.035 + r() * .05), 0, 7); x.fill(); } } }
      }
      x.fillRect(0, Hh * .84, W, Hh * .16); var tx = new T.CanvasTexture(c); tx.wrapS = T.RepeatWrapping; tx.anisotropy = 4; return tx;
    }
    [[235, 40, 4, 11, .55], [196, 34, 4, 77, .30], [168, 25, 6, 345, .12]].forEach(function (l, li) {
      var geo = new T.CylinderGeometry(l[0], l[0], l[1], 128, 1, true), m = new T.ShaderMaterial({
        side: T.DoubleSide, transparent: true, depthWrite: false, uniforms: { m: { value: trees(l[3]) }, rp: { value: l[2] }, f: { value: l[4] } },
        vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
        fragmentShader: NOISE + 'uniform sampler2D m;uniform float rp,f;varying vec2 u;varying vec3 w;void main(){float a=texture2D(m,vec2(u.x*rp,u.y)).a;if(a<.03)discard;vec3 c=mix(vec3(.004,.013,.012),' + FOGC + '*1.15,f+.35*(1.-u.y));' +
          'float g=exp(-pow(w.x/62.,2.))*step(w.z,-100.);c+=vec3(.020,.060,.016)*g*(1.-u.y)*(1.2-f)*(.5+ns(w.xy*1.3));gl_FragColor=vec4(fin(c),a);}'
      }); var me = new T.Mesh(geo, m); me.position.set(0, l[1] / 2 - 1 + (2 - li) * 2.4, -72); me.renderOrder = -3 + li; S.add(me);
    });

    /* 照明塔・光の筋・灯り */
    var bk = (function () { var c = document.createElement('canvas'); c.width = c.height = 128; var x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.07, 'rgba(255,255,250,.95)'); gr.addColorStop(.16, 'rgba(240,255,235,.34)'); gr.addColorStop(.45, 'rgba(200,240,210,.07)'); gr.addColorStop(1, 'rgba(180,230,200,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
    var glows = [], cones = [];
    POLES.forEach(function (p, i) {
      var gy = H(p[0], p[2]), pole = new T.Mesh(new T.CylinderGeometry(.16, .3, p[1] - gy, 6), new T.MeshBasicMaterial({ color: 0x0b1816 })); pole.position.set(p[0], (p[1] + gy) / 2, p[2]); S.add(pole);
      for (var k = 0; k < 6; k++) { var s = new T.Sprite(new T.SpriteMaterial({ map: bk, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .95 })); s.position.set(p[0] + (k % 3 - 1) * 1.7, p[1] + (k < 3 ? .7 : -.7), p[2]); s.userData = 3.5; S.add(s); glows.push(s); }
      var big = new T.Sprite(new T.SpriteMaterial({ map: bk, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .30 })); big.position.set(p[0], p[1], p[2]); big.userData = 20; S.add(big); glows.push(big);
      var a = new T.Vector3(p[0], p[1], p[2]), b = new T.Vector3(p[3], H(p[3], p[4]), p[4]), len = a.distanceTo(b), cg = new T.CylinderGeometry(1.4, len * .30, len, 28, 1, true);
      var cm = new T.Mesh(cg, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { t: U.t, k: { value: i < 4 ? .075 : .03 } }, vertexShader: 'varying vec2 u;varying vec3 n,v;void main(){u=uv;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec2 u;varying vec3 n,v;uniform float k;void main(){float e=pow(abs(dot(normalize(n),normalize(v))),1.7);float a=e*pow(u.y,1.5)*k;gl_FragColor=vec4(vec3(.72,.95,.80)*a,1.);}' }));
      cm.position.copy(a).add(b).multiplyScalar(.5); cm.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), a.clone().sub(b).normalize()); S.add(cm); cones.push(cm);
    });

    /* 足もとの芝：カメラの前だけに植える */
    var NB = mob ? 15000 : 52000, blade = new T.BufferGeometry(), bp = [], ix = [];
    for (i = 0; i < 4; i++) { var v = i / 4; bp.push(-.5 * (1 - v * .72), v, 0, .5 * (1 - v * .72), v, 0); } bp.push(0, 1, 0); for (i = 0; i < 3; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); ix.push(6, 7, 8);
    var bg = new T.InstancedBufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(bp, 3)); bg.setIndex(ix);
    var off = new Float32Array(NB * 4), rs = new Float32Array(NB * 2), sd = 9; function rnd() { sd = (sd * 48271) % 2147483647; return sd / 2147483647; }
    for (i = 0; i < NB; i++) { var bx, bz; if (i % 10 < 7) { var d = .07 * Math.pow(60, rnd()), an = (rnd() - .5) * 1.8; bx = -.05 + Math.sin(an) * d; bz = .46 - Math.cos(an) * d; } else { bx = -.1 + (rnd() - .5) * 4.2; bz = 3.4 - rnd() * 4.4; } off[i * 4] = bx; off[i * 4 + 1] = H(bx, bz) - .001; off[i * 4 + 2] = bz; off[i * 4 + 3] = rnd() * 6.283; rs[i * 2] = .55 + rnd() * .75; rs[i * 2 + 1] = rnd(); }
    bg.setAttribute('o', new T.InstancedBufferAttribute(off, 4)); bg.setAttribute('r', new T.InstancedBufferAttribute(rs, 2)); bg.instanceCount = NB;
    var grass = new T.Mesh(bg, new T.ShaderMaterial({
      side: T.DoubleSide, uniforms: U,
      vertexShader: NOISE + 'attribute vec4 o;attribute vec2 r;uniform float t;uniform vec3 ball;varying float h,s,dc;varying vec3 w;void main(){h=position.y;s=r.y;float dcam=length(o.xz-vec2(-.05,.46));float hh=.030*r.x*(1.+.5*smoothstep(.3,2.5,dcam));float wd=.0030*(1.+dcam*1.6);' +
        'float dt=length(o.xz);hh*=mix(.35,1.,smoothstep(.012,.075,dt));vec2 dir=vec2(cos(o.w),sin(o.w));float wind=ns(o.xz*2.2+vec2(t*.55,t*.2))-.35;float bend=(.35+r.y*.9)*h*h;' +
        'vec3 q=vec3(o.x+dir.x*position.x*wd,o.y+position.y*hh,o.z+dir.y*position.x*wd);q.xz+=vec2(-dir.y,dir.x)*bend*hh*.75+vec2(wind*.9,wind*.3)*h*h*hh;q.y-=bend*hh*.22;w=q;dc=length(cameraPosition-q);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}',
      fragmentShader: FIN + 'varying float h,s,dc;varying vec3 w;uniform vec3 ball;uniform float near;void main(){vec3 a=mix(vec3(.004,.018,.005),mix(vec3(.036,.170,.018),vec3(.105,.330,.036),s*s),pow(h,1.5));a+=vec3(.26,.42,.10)*pow(h,4.)*smoothstep(.55,1.,s)*.55;' +
        'float rr=length(w.xz-vec2(.0,-.05));float pool=mix(.24,1.30,exp(-rr*rr*1.6));float sh=1.-.82*exp(-pow(length(w.xz-ball.xz-vec2(.016,.004))/.038,2.))*step(ball.y,' + (BALL0 + .02).toFixed(4) + ');a*=pool*sh;' +
        'float f=smoothstep(1.4,4.5,dc);a=mix(a,vec3(.030,.120,.022)*.9,f*.7);a*=1.-smoothstep(.17,.05,dc)*.85;gl_FragColor=vec4(fin(a*1.25),1.);}'
    })); grass.frustumCulled = false; S.add(grass);

    /* カップのまわりの短い芝 */
    var NG = mob ? 14000 : 42000, gg = new T.InstancedBufferGeometry(), go = new Float32Array(NG * 4), gr2 = new Float32Array(NG * 2); gg.setAttribute('position', new T.Float32BufferAttribute(bp, 3)); gg.setIndex(ix);
    for (i = 0; i < NG; i++) { var gd = .062 + Math.pow(rnd(), .62) * 1.15, ga = rnd() * 6.283, gx = PIN.x + Math.cos(ga) * gd, gz = PIN.z + Math.sin(ga) * gd; go[i * 4] = gx; go[i * 4 + 1] = H(gx, gz); go[i * 4 + 2] = gz; go[i * 4 + 3] = rnd() * 6.283; gr2[i * 2] = .6 + rnd() * .6; gr2[i * 2 + 1] = rnd(); }
    gg.setAttribute('o', new T.InstancedBufferAttribute(go, 4)); gg.setAttribute('r', new T.InstancedBufferAttribute(gr2, 2)); gg.instanceCount = NG;
    var gs = new T.Mesh(gg, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: U,
      vertexShader: 'attribute vec4 o;attribute vec2 r;varying float h,s,e;varying vec3 w;void main(){h=position.y;s=r.y;float dc=length(o.xz-vec2(' + PIN.x.toFixed(1) + ',' + PIN.z.toFixed(1) + '));e=smoothstep(1.2,.55,dc);vec2 d=vec2(cos(o.w),sin(o.w));float hh=.0125*r.x*e;float b=h*h*(.5+r.y);vec3 q=vec3(o.x+d.x*position.x*.0034,o.y-.001+h*hh,o.z+d.y*position.x*.0034);q.xz+=vec2(-d.y,d.x)*b*hh*1.1;w=q;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}',
      fragmentShader: FIN + 'varying float h,s,e;varying vec3 w;uniform vec3 ball;uniform float bs;void main(){float st=step(.5,fract((w.x+w.z)*.19)),su=step(.5,fract((w.x-w.z)*.19));vec3 a=mix(vec3(.030,.150,.020),mix(vec3(.050,.225,.028),vec3(.115,.36,.045),s),h);a*=.9+.2*(st*.6+su*.4);float hb=max(ball.y-w.y,0.);a*=1.-.75*exp(-pow(length(w.xz-ball.xz)/(.034*bs+hb*.05),2.))*exp(-hb*4.);float cl=exp(-length(cameraPosition-w)*.85);a*=mix(1.55,mix(.62,1.35,smoothstep(1.1,.05,length(w.xz-vec2(0.,-152.)))),smoothstep(.12,.42,cl));gl_FragColor=vec4(fin(a),1.);}' })); gs.frustumCulled = false; S.add(gs);

    /* ティー */
    var tee = new T.Group(), tm = new T.ShaderMaterial({ vertexShader: 'varying vec3 n;varying float y;void main(){n=normal;y=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 n;varying float y;void main(){float l=.16+.62*max(dot(normalize(n),normalize(vec3(-.6,.5,.6))),0.)+.35*max(dot(normalize(n),normalize(vec3(.8,.2,-.5))),0.);gl_FragColor=vec4(pow(vec3(.93,.95,.90)*l,vec3(.4545)),1.);}' });
    var pts = [[.0035, 0], [.0035, .030], [.005, .036], [.0098, .0405], [.0098, .042], [.006, .0415]].map(function (a) { return new T.Vector2(a[0], a[1]); }); tee.add(new T.Mesh(new T.LatheGeometry(pts, 24), tm)); tee.position.set(0, TEE_Y - .002, 0); S.add(tee);

    /* 球：くぼみは面の計算で作る（どこまで寄っても荒れない） */
    var ISF = 'const float TAU=6.2831853,PHI=1.6180340;vec4 isf(vec3 p,float n){float k=max(2.,floor(log2(n*TAU*.5*sqrt(5.)*(1.-p.z*p.z))/log2(PHI+1.)));float Fk=pow(PHI,k)/sqrt(5.);vec2 F=vec2(floor(Fk+.5),floor(Fk*PHI+.5));vec2 ka=2.*F/n;vec2 kb=TAU*(fract((F+1.)*PHI)-(PHI-1.));mat2 iB=mat2(ka.y,-ka.x,kb.y,-kb.x)/(ka.y*kb.x-ka.x*kb.y);vec2 c=floor(iB*vec2(atan(p.y,p.x),p.z-1.+1./n));float d=8.;vec3 bq=p;for(int s=0;s<4;s++){vec2 uv=vec2(s==1||s==3?1.:0.,s>=2?1.:0.);float id=clamp(dot(F,uv+c),0.,n-1.);float ph=TAU*fract(id*PHI);float ct=1.-(2.*id+1.)/n;float st=sqrt(max(0.,1.-ct*ct));vec3 q=vec3(cos(ph)*st,sin(ph)*st,ct);float ds=dot(q-p,q-p);if(ds<d){d=ds;bq=q;}}return vec4(bq,sqrt(d));}';
    var ball = new T.Mesh(new T.SphereGeometry(BR, mob ? 48 : 72, mob ? 32 : 48), new T.ShaderMaterial({
      uniforms: { g: { value: 0 }, sm: { value: 1 } }, vertexShader: 'varying vec3 o,w;varying mat3 M;void main(){o=normalize(position);M=mat3(modelMatrix);vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
      fragmentShader: 'varying vec3 o,w;varying mat3 M;uniform float g,sm;' + ISF + 'void main(){vec3 p=normalize(o);vec4 q=isf(p,352.);float r=.086;float x=q.w/r;float in0=1.-smoothstep(.90,1.0,x);vec3 dn=p+(q.xyz-p)*in0*-1.55*x*sm;vec3 N=normalize(M*normalize(dn)),N0=normalize(M*p),V=normalize(cameraPosition-w);' +
        'float ao=mix(1.,.80+.20*x*x,in0*sm);vec3 a=vec3(.93,.95,.92)*ao;vec3 c=a*(vec3(.030,.055,.060)+vec3(1.,.98,.92)*max(dot(N,normalize(vec3(-.72,.62,.42))),0.)*.80+vec3(.85,.97,.90)*pow(max(dot(N,normalize(vec3(.62,.34,-.78))),0.),1.2)*1.05+vec3(.85,.97,.92)*pow(max(dot(N,normalize(vec3(-.7,.3,-.8))),0.),1.6)*.65+vec3(.10,.30,.07)*max(-N0.y,0.)*.42);' +
        'vec3 Hh=normalize(V+normalize(vec3(-.72,.62,.42)));c+=vec3(1.)*pow(max(dot(N,Hh),0.),70.)*.38;c+=vec3(.7,.9,.8)*pow(1.-max(dot(N0,V),0.),4.)*.22;c*=mix(1.,.55+.45*smoothstep(-.95,.1,N0.y),1.-g);c+=g*vec3(.5,.62,.5);gl_FragColor=vec4(pow(max(c,0.),vec3(.4545)),1.);}'
    })); S.add(ball);
    var halo = new T.Sprite(new T.SpriteMaterial({ map: bk, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); S.add(halo);

    /* 軌跡：芝の緑1色 */
    var NP = 220, tp = [], tv = new T.Vector3(); for (i = 0; i <= NP; i++) { var pp = mix(P_HIT + .0005, P_LAND, i / NP); tp.push(ballAt(pp, new T.Vector3())); }
    var tg = new T.BufferGeometry(), ta = new Float32Array((NP + 1) * 6), tn = new Float32Array((NP + 1) * 6), tu = new Float32Array((NP + 1) * 4), ti = [];
    for (i = 0; i <= NP; i++) { var c0 = tp[i], nx = tp[Math.min(NP, i + 1)].clone().sub(tp[Math.max(0, i - 1)]).normalize(); for (var e = 0; e < 2; e++) { ta.set([c0.x, c0.y, c0.z], i * 6 + e * 3); tn.set([nx.x, nx.y, nx.z], i * 6 + e * 3); tu.set([i / NP, e ? 1 : -1], i * 4 + e * 2); } if (i < NP) ti.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    tg.setAttribute('position', new T.BufferAttribute(ta, 3)); tg.setAttribute('dr', new T.BufferAttribute(tn, 3)); tg.setAttribute('uv', new T.BufferAttribute(tu, 2)); tg.setIndex(ti);
    var trU = { h: { value: 0 }, a: { value: 1 }, px: { value: .004 } }, tr = new T.Mesh(tg, new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: trU,
      vertexShader: 'attribute vec3 dr;varying vec2 u;uniform float px;void main(){u=uv;vec4 q=modelViewMatrix*vec4(position,1.);vec3 d=normalize((modelViewMatrix*vec4(dr,0.)).xyz);vec3 s=normalize(cross(d,normalize(-q.xyz)));q.xyz+=s*uv.y*(.03+px*-q.z);gl_Position=projectionMatrix*q;}',
      fragmentShader: 'varying vec2 u;uniform float h,a;void main(){if(u.x>h)discard;float w=abs(u.y);float core=smoothstep(.22,.08,w),gl=pow(1.-w,2.4);float tail=mix(.16,1.,smoothstep(h-.62,h,u.x));vec3 c=vec3(.34,.95,.20)*gl*.62+vec3(.86,1.,.74)*core*.9;gl_FragColor=vec4(c*tail*a,1.);}'
    })); tr.frustumCulled = false; S.add(tr);

    /* 旗とカップ */
    var flag = new T.Group(), pm = new T.MeshBasicMaterial({ color: 0xdfe8dc }), pl = new T.Mesh(new T.CylinderGeometry(.009, .011, 2.45, 8), pm); pl.position.y = 1.225; flag.add(pl);
    var fm = new T.Mesh(new T.PlaneGeometry(.74, .48, 26, 10), new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { t: U.t }, vertexShader: 'uniform float t;varying float s;varying vec2 u;void main(){u=uv;vec3 p=position;float k=uv.x;float w=sin(k*7.-t*4.6+uv.y*1.4)*.075*k;p.z+=w;p.y-=k*k*.05;s=cos(k*7.-t*4.6+uv.y*1.4)*k;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'varying float s;varying vec2 u;void main(){vec3 c=vec3(.13,.62,.06)*(1.+s*.42);gl_FragColor=vec4(pow(c,vec3(.4545)),1.);}' }));
    fm.position.set(.375, 2.18, 0); flag.add(fm); flag.position.set(PIN.x, CUP_Y, PIN.z); S.add(flag);

    /* 打った瞬間に飛ぶ芝 */
    var NC = 26, chips = [], cg2 = new T.BufferGeometry(); cg2.setAttribute('position', new T.BufferAttribute(new Float32Array([-.0011, -.011, 0, .0011, -.011, 0, .0004, .012, .003]), 3)); for (i = 0; i < NC; i++) { var cmh = new T.Mesh(cg2, new T.MeshBasicMaterial({ color: new T.Color().setHSL(.27 + rnd() * .05, .55, .22 + rnd() * .22), side: T.DoubleSide, transparent: true })); cmh.userData = { v: [(rnd() - .5) * .95, .5 + rnd() * 1.25, -(.35 + rnd() * 1.5)], r: rnd() * 6, w: (rnd() - .5) * 22 }; cmh.visible = false; S.add(cmh); chips.push(cmh); }

    /* カメラ：場面ごとの位置を、なめらかにつなぐ */
    var asp = 1.6, VW = 1600, VH = 1000, port = false, B = new T.Vector3(), Q = new T.Vector3(), po = new T.Vector3(), lo = new T.Vector3(), p2 = new T.Vector3(), l2 = new T.Vector3();
    var shots = [
      { p: 0, f: function (b, o, l) { if (port) { o.set(-.012, BALL0 + .055, .50); l.set(-.006, BALL0 + .066, 0); } else { o.set(-.094, BALL0 + .040, .335); l.set(-.078, BALL0 + .032, 0); } return port ? 30 : 30; } },
      { p: .050, f: function (b, o, l) { if (port) { o.set(-.03, BALL0 + .02, .44); l.set(-.004, BALL0 + .05, 0); } else { o.set(-.080, BALL0 + .030, .30); l.set(-.058, BALL0 + .03, 0); } return 31; } },
      { p: .125, f: function (b, o, l) { o.set(b.x * .35 - 1.2, Math.max(b.y * .5, TEE_Y + .5), Math.min(b.z + 8.5, .34)); l.set(b.x + .6, b.y * .96 + (port ? 1.2 : -.4), b.z); return port ? 58 : 46; } },
      { p: .27, f: function (b, o, l) { o.set(b.x - 3.2, b.y + 1.6, b.z + 13); l.set(b.x + (port ? 0 : -2.4), b.y + (port ? 1.2 : -2.6), b.z - 10); return port ? 60 : 46; } },
      { p: .44, f: function (b, o, l) { o.set(b.x + 15, b.y + 7.5, b.z + 13); l.set(b.x + (port ? 0 : -4), b.y - 7.5, b.z - 24); return port ? 62 : 46; } },
      { p: .60, f: function (b, o, l) { o.set(8.5, CUP_Y + 2.1, PIN.z - 9); l.set(b.x * .8 + (port ? 0 : 9), b.y * .72 + 1.2, b.z); return port ? 62 : 48; } },
      { p: .70, f: function (b, o, l) { o.set(4.6, CUP_Y + 1.15, PIN.z - 5.2); l.set(b.x * .7 + (port ? 0 : .9), mix(CUP_Y, b.y, .7) + .15, b.z); return port ? 54 : 42; } },
      { p: .85, f: function (b, o, l) { o.set(1.05, CUP_Y + .50, PIN.z - 1.75); l.set(mix(PIN.x, b.x, .35) + (port ? 0 : .30), CUP_Y + .10, mix(PIN.z, b.z, .4)); return port ? 46 : 36; } },
      { p: .90, f: function (b, o, l) { o.set(.36, CUP_Y + .62, PIN.z + .52); l.set(PIN.x, CUP_Y - .02, PIN.z); return 34; } },
      { p: .94, f: function (b, o, l) { o.set(.34, CUP_Y + .58, PIN.z + .49); l.set(PIN.x, CUP_Y - .02, PIN.z); return 34; } },
      { p: 1, f: function (b, o, l) { o.set(.002, CUP_Y + .085, PIN.z + .004); l.set(PIN.x, CUP_Y - .4, PIN.z); return 34; } }];
    function cam(p) {
      var i = 0; while (i < shots.length - 2 && p > shots[i + 1].p) i++; var a = shots[i], b = shots[i + 1], k = clamp((p - a.p) / (b.p - a.p), 0, 1); k = i === 1 ? k * k * (2 - k) : k * k * (3 - 2 * k);
      var f1 = a.f(B, po, lo), f2 = b.f(B, p2, l2); po.lerp(p2, k); lo.lerp(l2, k); lo.lerp(B, .92 * Math.max(sst(P_HIT, P_HIT + .012, p) * (1 - sst(.095, .125, p)), sst(.452, .485, p) * (1 - sst(.55, .595, p)))); var gy = H(po.x, po.z); if (p < .9 && po.y < gy + .02) po.y = gy + .02; if (po.y < .6 && p > .06) po.y = .6;
      C.position.copy(po); C.lookAt(lo); C.fov = mix(f1, f2, k);
      var u = sst(.845, .90, p) * (1 - sst(.945, .985, p)), low = VH < 500 && !port, z = low ? 1 - sst(.05, .1, p) : 0, sx = u * (port ? .04 : .25) + z * .095, sy = u * (port ? .06 : .15);
      if (sx || sy) C.setViewOffset(VW, VH, -sx * VW, sy * VH, VW, VH); else if (C.view) C.clearViewOffset(); C.updateProjectionMatrix();
    }
    var cur = 0, spin = 0, api = {
      three: { S: S, C: C, R: R, U: U },
      set: function (p) {
        cur = p; ballAt(p, B); cam(p); var d = C.position.distanceTo(B), fly = sst(P_HIT, .16, p) * (1 - sst(.70, .84, p)), s = Math.max(1, mix(1, d * (port ? .36 : .30), fly)); if (p > .70) s = Math.max(s, mix(1, 1.6, 1 - sst(.84, .9, p)));
        ball.scale.setScalar(s); ball.position.copy(B); if (p > P_LAND && p < P_CUP) ball.position.y += BR * (s - 1) * .9; ball.visible = p < .962; spin = p < P_LAND ? p * 190 : P_LAND * 190 - (p - P_LAND) * 330; ball.rotation.set(p <= P_HIT ? .5 : spin, .4, 0); ball.material.uniforms.g.value = fly * .55; ball.material.uniforms.sm.value = 1 - fly * .65;
        halo.position.copy(ball.position); halo.scale.setScalar(BR * s * 15); halo.material.opacity = fly * .62; U.ball.value.copy(B); U.bs.value = p > P_LAND ? 1.7 : 1;
        trU.h.value = clamp((p - P_HIT) / (P_LAND - P_HIT), 0, 1); trU.a.value = sst(P_HIT, .09, p) * (1 - sst(.74, .84, p)); trU.px.value = port ? .0062 : .0044; tr.visible = p > P_HIT && p < .85;
        grass.visible = p < .2; gs.visible = p > .80; tee.rotation.x = -sst(P_HIT, P_HIT + .02, p) * 1.1; tee.position.y = TEE_Y - .002 + sst(P_HIT, P_HIT + .02, p) * .03; tee.visible = p < .12;
        var ct = (p - P_HIT) * 13; chips.forEach(function (c) { var u = c.userData; c.visible = p > P_HIT && ct < 1.15; if (!c.visible) return; c.position.set(u.v[0] * ct * .5, TEE_Y + .02 + u.v[1] * ct * .42 - 1.0 * ct * ct * .42, u.v[2] * ct * .5); c.rotation.set(u.r + u.w * ct, u.r * 2, u.w * ct * .6); c.material.opacity = 1 - sst(.7, 1.15, ct); });
        var bo = 1 - sst(.05, .14, p); glows.forEach(function (g, i) { var ds = C.position.distanceTo(g.position); g.scale.setScalar(g.userData * (.75 + ds * .006) * (1 + bo * .5)); });
        flag.position.y = CUP_Y + sst(.80, .875, p) * 3.2; flag.visible = p < .875; return api;
      },
      info: function (p) { ballAt(p, Q); return { yd: Math.max(0, Math.hypot(Q.x, Q.z)) * 165 / 152, h: Math.max(0, Q.y - (p > P_LAND ? H(Q.x, Q.z) : TEE_Y) - .06) }; },
      render: function (t) { U.t.value = t; R.render(S, C); },
      resize: function (w, h, dpr) { VW = w; VH = h; asp = w / h; port = asp < .85; C.aspect = asp; R.setPixelRatio(dpr); R.setSize(w, h, false); C.updateProjectionMatrix(); api.set(cur); },
      dispose: function () { R.dispose(); }
    };
    return api;
  }
  window.GolfScene = { create: create, P_HIT: P_HIT, P_LAND: P_LAND, P_CUP: P_CUP };
})();
