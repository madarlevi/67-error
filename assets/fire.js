// The explosion: a ring of fire that bursts from the picture over the whole screen
// and burns out. Drawn by a shader.
(() => {
  'use strict';
  const SECONDS = 2.7;
  const MAX_SIZE = 960; // longer side of the canvas, enough for fire and easy on slow machines

  const VERTEX = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }';
  const FRAGMENT = `
precision highp float;
uniform vec2 size, middle;
uniform float time, seed;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
const mat2 TURN = mat2(1.6, 1.2, -1.2, 1.6);
float clouds(vec2 p) {
  float sum = 0., part = .5;
  for (int i = 0; i < 5; i++) { sum += part * noise(p); p = TURN * p; part *= .5; }
  return sum;
}
// thin bright threads where the noise crosses its middle
float threads(vec2 p) {
  float sum = 0., part = .55;
  for (int i = 0; i < 4; i++) { float n = 1. - abs(2. * noise(p) - 1.); sum += part * n * n * n; p = TURN * p; part *= .5; }
  return sum;
}

void main() {
  // 1 is the far edge of the screen
  float reach = length(max(middle, size - middle));
  vec2 p = (gl_FragCoord.xy - middle) / reach;
  float r = length(p);
  vec2 way = p / max(r, .001);
  float front = 1.35 * (1. - exp(-5.5 * time));
  float slow = time * .22;

  // The pattern grows with the blast and curls. Streaks change quickly around the
  // middle but slowly on the way out, that makes the tongues of flame.
  vec2 q = p / (.30 + front) * 7. + seed;
  vec2 curl = vec2(clouds(q * 1.2 + slow), clouds(q * 1.2 + 7.7 - slow)) - .5;
  vec2 ray = way * (8. + r * 2.5) + curl * 1.6 + seed;
  float streaks = clouds(ray - way * time * .6);
  float edge = front + ((streaks - .5) * .8 + curl.x * .5) * front * .75;

  float outer = 1. - smoothstep(edge - .16 * front, edge + .02, r);
  float hole = .03 + .20 * time;
  float inner = smoothstep(hole * .3, hole + .26 * front, r + curl.y * .25);

  float body = clouds(q * 1.4 + curl * 4. - way * time * .5);
  float line = threads(q * .9 + curl * 3.4 - way * time * .35);
  float mass = body * .55 + streaks * .55;
  float burnt = .95 * (1. - exp(-1.5 * max(time - .08, 0.)));
  float heat = mass * .62 + line * .62;

  // Fire breaks up into threads, thin smoke colored haze stays between them.
  float flame = smoothstep(burnt * .72, burnt * .72 + .34, heat * inner + .22 * (1. - burnt));
  float haze = smoothstep(.30, .75, mass) * inner * .45 * (1. - burnt);
  float fire = max(flame, haze) * outer;

  // a thin shock wave that runs ahead
  float wave = smoothstep(.05, 0., abs(r - front * 1.2 - (streaks - .5) * .08)) * (1. - smoothstep(.04, .22, time));
  fire = max(fire, wave * body * .7);

  float far = clamp(r / max(front, .01), 0., 1.);
  float glow = (heat - .42) * 1.9 + far * far * .42 * (1. - burnt * .5) + .10 * (1. - burnt);
  vec3 color = mix(vec3(.55, .15, .01), vec3(.96, .50, .07), smoothstep(-.10, .25, glow));
  color = mix(color, vec3(1., .77, .27), smoothstep(.22, .55, glow));
  color = mix(color, vec3(1., .95, .70), smoothstep(.55, .95, glow));
  float alpha = clamp(fire * (.62 + glow * .8), 0., 1.) * (1. - smoothstep(${(SECONDS - 0.7).toFixed(1)}, ${SECONDS.toFixed(1)}, time));
  gl_FragColor = vec4(color * alpha, alpha);
}`;

  /** Returns `fire(x, y)`, or null when the browser has no WebGL and the CSS explosion has to do. */
  function createFire() {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl', { antialias: false, depth: false });
    if (!gl) return null;
    const parallel = gl.getExtension('KHR_parallel_shader_compile');
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program); // runs in the background until its result is asked for

    let uniforms;
    function prepare() {
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const corner = gl.getAttribLocation(program, 'a');
      gl.enableVertexAttribArray(corner);
      gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
      uniforms = ['size', 'middle', 'time', 'seed'].map((name) => gl.getUniformLocation(program, name));
      return true;
    }

    canvas.className = 'fire';
    canvas.setAttribute('aria-hidden', 'true');
    let frame = 0;

    return function fire(x, y) {
      cancelAnimationFrame(frame);
      if (!uniforms) {
        const wait = parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR);
        if (wait || prepare()) frame = requestAnimationFrame(() => fire(x, y));
        return;
      }
      const [size, middle, time, seed] = uniforms;
      const scale = Math.min(1, MAX_SIZE / Math.max(innerWidth, innerHeight));
      canvas.width = Math.max(1, Math.round(innerWidth * scale));
      canvas.height = Math.max(1, Math.round(innerHeight * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, canvas.width, canvas.height);
      gl.uniform2f(middle, x * scale, canvas.height - y * scale);
      gl.uniform1f(seed, Math.random() * 50);
      document.body.append(canvas);
      let start;
      const draw = (now) => {
        start ??= now;
        const age = (now - start) / 1000;
        if (age > SECONDS || gl.isContextLost()) { canvas.remove(); return; }
        gl.uniform1f(time, age + 0.03);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        frame = requestAnimationFrame(draw);
      };
      frame = requestAnimationFrame(draw);
    };
  }

  window.E67 = { ...window.E67, createFire };
})();
