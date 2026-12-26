/* =========================================================
   KEY LIGHT — relightable hero typography (WebGL)
   The wordmark is rasterised into a height map (blurred
   alpha = relief, sharp alpha = albedo mask). A fragment
   shader computes surface normals from the height map and
   lights them with a point light that follows the cursor,
   so the letters behave like embossed paper under a softbox.
   The letters are tinted gold, with gold specular highlights.
   ========================================================= */
(function () {
  const VERT = `
    attribute vec2 p;
    void main(){ gl_Position = vec4(p, 0.0, 1.0); }
  `;

  const FRAG = `
    precision highp float;
    uniform sampler2D uTex;
    uniform vec2  uRes;
    uniform vec2  uLight;     // px, origin bottom-left
    uniform float uTime;
    uniform float uPower;     // 0..1 overall exposure
    uniform float uRadius;

    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }

    void main(){
      vec2 uv = gl_FragCoord.xy / uRes;
      vec2 px = 1.0 / uRes;

      vec4 t  = texture2D(uTex, uv);
      float h  = t.r;
      float m  = t.g;

      float hx = texture2D(uTex, uv + vec2(px.x, 0.)).r - texture2D(uTex, uv - vec2(px.x, 0.)).r;
      float hy = texture2D(uTex, uv + vec2(0., px.y)).r - texture2D(uTex, uv - vec2(0., px.y)).r;
      vec3 n = normalize(vec3(-hx * 9.0, -hy * 9.0, 1.0));

      vec3 pos = vec3(gl_FragCoord.xy, h * 60.0);
      vec3 L   = vec3(uLight, uRadius * .55) - pos;
      float d  = length(L);
      L /= d;

      float att  = 1.0 / (1.0 + pow(d / uRadius, 2.6));
      float diff = max(dot(n, L), 0.0);
      vec3  H    = normalize(L + vec3(0., 0., 1.));
      float spec = pow(max(dot(n, H), 0.0), 48.0) * m;

      vec3 paper    = vec3(.95, .83, .58);     // a soft champagne gold rather than paper
      vec3 backdrop = vec3(.055, .052, .05);
      // faint seamless-paper texture on the backdrop
      backdrop *= .85 + .3 * hash(floor(gl_FragCoord.xy / 3.0));
      vec3 albedo = mix(backdrop, paper, m);

      vec3 warm = vec3(1.0, .9, .76);
      vec3 gold = vec3(1.0, .88, .64);          // metallic: the highlight takes the metal's colour
      vec3 col  = albedo * (.012 + diff * att * warm * 1.9) + spec * att * gold * 1.35;

      // ambient bounce so the wordmark never fully disappears
      col += paper * m * .018;

      // vignette + exposure
      float v = smoothstep(1.25, .25, length(uv - .5) * 1.4);
      col *= v * uPower;

      // film grain
      col += (hash(gl_FragCoord.xy + fract(uTime) * 97.0) - .5) * .035;

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  function compile(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }

  function KeyLight(canvas) {
    const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false });
    if (!gl) { canvas.classList.add('no-webgl'); return null; }

    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog); gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = {};
    ['uTex', 'uRes', 'uLight', 'uTime', 'uPower', 'uRadius'].forEach(n => u[n] = gl.getUniformLocation(prog, n));

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

    const state = {
      w: 0, h: 0, dpr: 1,
      target: { x: .5, y: .45 }, light: { x: .5, y: .45 },
      lastMove: -1e9, power: 0, powerTarget: 1, scroll: 0,
    };

    function buildHeightMap() {
      const { w, h } = state;
      const draw = (blur) => {
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const x = c.getContext('2d');
        x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
        if (blur) x.filter = `blur(${blur}px)`;
        x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
        const big = Math.min(w * .24, h * .42);
        x.font = `400 ${big}px "Instrument Serif", serif`;
        x.fillText('ACTINIC', w / 2, h * .5);
        x.font = `italic 400 ${big * .92}px "Instrument Serif", serif`;
        x.fillText('Light', w / 2 + w * .1, h * .5 + big * .78);
        return x.getImageData(0, 0, w, h).data;
      };
      const soft = draw(Math.max(3, w / 260));
      const sharp = draw(0);
      const out = new Uint8Array(w * h * 4);
      for (let i = 0; i < out.length; i += 4) {
        out[i] = soft[i];          // R: relief
        out[i + 1] = sharp[i];     // G: albedo mask
        out[i + 3] = 255;
      }
      gl.bindTexture(gl.TEXTURE_2D, tex);
      // flip manually-built data to match FLIP_Y via an intermediate canvas-less path
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      const flipped = new Uint8Array(out.length);
      const row = w * 4;
      for (let y = 0; y < h; y++) flipped.set(out.subarray(y * row, y * row + row), (h - 1 - y) * row);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, flipped);
    }

    function resize() {
      state.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const r = canvas.getBoundingClientRect();
      state.w = Math.max(2, Math.round(r.width * state.dpr));
      state.h = Math.max(2, Math.round(r.height * state.dpr));
      canvas.width = state.w; canvas.height = state.h;
      gl.viewport(0, 0, state.w, state.h);
      buildHeightMap();
    }

    function onMove(e) {
      const r = canvas.getBoundingClientRect();
      state.target.x = (e.clientX - r.left) / r.width;
      state.target.y = (e.clientY - r.top) / r.height;
      state.lastMove = performance.now();
    }

    let raf = 0, visible = true;
    function frame(t) {
      raf = requestAnimationFrame(frame);
      if (!visible) return;
      // idle: orbit the light slowly across the wordmark
      if (t - state.lastMove > 2600) {
        const s = t * .00028;
        const tall = state.h > state.w;            // phones: keep the beam on the wordmark
        state.target.x = .5 + Math.cos(s) * (tall ? .22 : .34);
        state.target.y = (tall ? .5 : .48) + Math.sin(s * 1.7) * (tall ? .06 : .16);
      }
      state.light.x += (state.target.x - state.light.x) * .075;
      state.light.y += (state.target.y - state.light.y) * .075;
      state.power += (state.powerTarget * (1 - state.scroll * .85) - state.power) * .05;

      gl.uniform1i(u.uTex, 0);
      gl.uniform2f(u.uRes, state.w, state.h);
      gl.uniform2f(u.uLight, state.light.x * state.w, (1 - state.light.y - state.scroll * .4) * state.h);
      gl.uniform1f(u.uTime, t * .001);
      gl.uniform1f(u.uPower, state.power);
      gl.uniform1f(u.uRadius, Math.min(state.w, state.h) * .55);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(canvas);

    window.addEventListener('resize', () => { clearTimeout(resize.t); resize.t = setTimeout(resize, 120); });
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onMove, { passive: true }); // a tap places the light on touch screens

    const start = () => { resize(); raf = requestAnimationFrame(frame); };
    (document.fonts && document.fonts.load)
      ? Promise.all([
          document.fonts.load('400 100px "Instrument Serif"'),
          document.fonts.load('italic 400 100px "Instrument Serif"'),
        ]).catch(() => {}).then(start)
      : start();

    return {
      setScroll(p) { state.scroll = p; },
      setPower(p) { state.powerTarget = p; },
    };
  }

  window.KeyLight = KeyLight;
})();
