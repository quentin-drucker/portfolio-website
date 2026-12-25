// The floor of scene.ts, cut down to its idea: distance to the nearest block, then grooves, then light. Drawn only when something changes.
const VIEW = 4.4;   // how much sand the picture is high, in the gallery's units
interface Block { x: number; y: number; w: number; h: number; turn: number; name: string }   // h = 0 makes it round

const shader = `precision highp float;uniform vec2 size;uniform float unit,view;uniform vec3 bg;uniform vec4 at[3];uniform vec2 turn[3];
  const float K=6.28318/.17;
  float line(float x){float s=sin(x*K);return s*.75+s*s*.45;}
  float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*p.y);}
  vec2 field(vec2 p){float d=9.,e=9.;for(int i=0;i<3;i++){vec2 q=p-at[i].xy;q=vec2(turn[i].y*q.x-turn[i].x*q.y,turn[i].x*q.x+turn[i].y*q.y);
    float m=at[i].w==0.?length(q)-at[i].z:length(max(abs(q)-at[i].zw+.02,0.))-.02;
    e=min(e,m-.62);float h=clamp(.5+.5*(d-m)/.7,0.,1.);d=mix(d,m,h)-.7*h*(1.-h);}return vec2(d,e);}
  float height(vec2 p){vec2 f=field(p);float ring=1.-smoothstep(-.02,.02,f.y);
    return mix(line(length(p+vec2(0.,7.))),line(f.x),ring)*smoothstep(0.,.09,f.x)+.9*exp(-pow(f.y/.05,2.));}
  float solid(vec2 p){float m=9.;for(int i=0;i<3;i++){vec2 q=p-at[i].xy;q=vec2(turn[i].y*q.x-turn[i].x*q.y,turn[i].x*q.x+turn[i].y*q.y);
    m=min(m,at[i].w==0.?length(q)-at[i].z:length(max(abs(q)-at[i].zw+.02,0.))-.02);}return m;}
  void main(){vec2 p=(gl_FragCoord.xy-size*.5)*unit;float e=max(.008,unit*.6),h=height(p),d=field(p).x;vec3 c;
    if(view<.5)c=mix(vec3(1.,.97,.9),bg*.32,clamp(d/2.4,0.,1.));
    else if(view<1.5)c=mix(bg*.22,vec3(1.,.97,.9),clamp((h+.32)/1.5,0.,1.));
    else{vec2 g=(vec2(height(p+vec2(e,0.)),height(p+vec2(0.,e)))-h)/e;float s=clamp(dot(g,normalize(vec2(.62,.78)))*.0052,-.36,.24);
      vec3 deep=bg*bg;c=bg*(1.+s+(hash(floor(gl_FragCoord.xy))-.5)*.05);c=mix(c,c*c*.62,clamp(-s*1.1,0.,1.));c*=mix(deep*.52,vec3(1.),smoothstep(-.05,.42,d));}
    gl_FragColor=vec4(mix(vec3(.11,.078,.047),c,smoothstep(-unit,unit,solid(p))),1.);}`;

export function start(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>(".stage")!, row = root.querySelector<HTMLElement>(".row")!, canvas = document.createElement("canvas"), gl = canvas.getContext("webgl", { antialias: false });
  if (!gl) return;
  const program = gl.createProgram()!;
  for (const [type, code] of [[gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"], [gl.FRAGMENT_SHADER, shader]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(program, s); }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn("The sand figure did not start:", gl.getProgramInfoLog(program)); return; }
  gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(program, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(program, "p"), 2, gl.FLOAT, false, 0, 0);
  const u = (name: string) => gl.getUniformLocation(program, name);

  const blocks: Block[] = [{ x: -1.45, y: .35, w: .5, h: .36, turn: .3, name: "Left block" }, { x: 0, y: -.65, w: .38, h: 0, turn: 0, name: "Round block" }, { x: 1.4, y: .5, w: .62, h: .3, turn: -.24, name: "Right block" }];
  let view = 2, frame = 0;
  const bg = getComputedStyle(root.closest(".study") ?? document.body).backgroundColor.match(/[\d.]+/g)!.slice(0, 3).map(n => +n / 255);
  const draw = () => {
    frame = 0; const { width: w, height: h } = stage.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, 2), unit = VIEW / h; if (!h) return;
    canvas.width = w * dpr; canvas.height = h * dpr; gl.viewport(0, 0, canvas.width, canvas.height);
    blocks.forEach((b, i) => {
      b.x = Math.max(-w * unit / 2 + b.w, Math.min(w * unit / 2 - b.w, b.x)); b.y = Math.max(-VIEW / 2 + .4, Math.min(VIEW / 2 - .4, b.y));
      Object.assign(handles[i].style, { left: w / 2 + b.x / unit + "px", top: h / 2 - b.y / unit + "px", width: Math.max(44, 2 * b.w / unit) + "px", height: Math.max(44, 2 * (b.h || b.w) / unit) + "px", borderRadius: b.h ? "0" : "50%", rotate: -b.turn + "rad" });
    });
    gl.uniform2f(u("size"), canvas.width, canvas.height); gl.uniform1f(u("unit"), VIEW / canvas.height); gl.uniform1f(u("view"), view); gl.uniform3fv(u("bg"), bg);
    gl.uniform4fv(u("at"), blocks.flatMap(b => [b.x, b.y, b.w, b.h])); gl.uniform2fv(u("turn"), blocks.flatMap(b => [Math.sin(-b.turn), Math.cos(b.turn)])); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const soon = () => { frame ||= requestAnimationFrame(draw); };
  const handles = blocks.map(b => {
    const el = document.createElement("button"); el.setAttribute("aria-label", `${b.name}: drag, or use the arrow keys`); let grip: number[] | null = null;
    el.onpointerdown = e => { el.setPointerCapture(e.pointerId); grip = [e.clientX, e.clientY, b.x, b.y]; };
    el.onpointermove = e => { if (!grip) return; const unit = VIEW / stage.clientHeight; b.x = grip[2] + (e.clientX - grip[0]) * unit; b.y = grip[3] - (e.clientY - grip[1]) * unit; soon(); };
    el.onpointerup = el.onpointercancel = () => { grip = null; };
    el.onkeydown = e => { const step = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, number[]>)[e.key]; if (!step) return; e.preventDefault(); b.x += step[0] * .1; b.y += step[1] * .1; soon(); };
    return el;
  });
  row.onclick = e => { const b = (e.target as Element).closest<HTMLElement>("[data-view]"); if (!b) return; view = +b.dataset.view!; row.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); soon(); };

  const size = new ResizeObserver(soon); size.observe(stage);
  const stop = () => { size.disconnect(); cancelAnimationFrame(frame); canvas.remove(); handles.forEach(h => h.remove()); row.hidden = true; };
  canvas.addEventListener("webglcontextlost", stop, { once: true });
  draw(); stage.append(canvas, ...handles); row.hidden = false;
  return () => { stop(); gl.getExtension("WEBGL_lose_context")?.loseContext(); };
}
