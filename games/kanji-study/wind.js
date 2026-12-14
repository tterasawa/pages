// A stationary texture with a flexible mesh over the loose locks of hair.
// Keep the drawing buffer so only the top left needs repainting after frame one.
export function wind(rig, actor) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = actor.naturalWidth
  canvas.className = 'wind'
  const gl = canvas.getContext('webgl', {
    antialias: false,
    depth: false,
    preserveDrawingBuffer: true,
  })
  if (!gl) return
  const program = gl.createProgram()
  function attach(type, code) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, code)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  attach(
    gl.VERTEX_SHADER,
    `
    attribute vec2 point;
    uniform float time;
    varying highp vec2 uv;
    void main(){
      uv=point/1254.;
      // Pin the roots, glove and scarf. Phase delay increases towards the tips.
      float x=point.x, y=point.y;
      float tip=1.-smoothstep(40.,465.,x);
      float edge=265.+.45*x-1.2*max(0.,x-215.);
      float weight=tip*(1.-smoothstep(edge-75.,edge,y));
      float phase=2.35*time+.009*x-.019*y;
      float breeze=.76+.24*sin(.96*time);
      vec2 offset=vec2(5.*sin(phase+.9),10.*sin(phase)+3.*sin(1.73*phase+.024*y));
      offset*=weight*breeze*smoothstep(0.,1.,time);
      // Pin the canvas boundary so the retained buffer never exposes an old edge.
      offset*=smoothstep(vec2(0.),vec2(70.,32.),point);
      vec2 p=(point+offset)/1254.;
      gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);
    }`,
  )
  attach(
    gl.FRAGMENT_SHADER,
    `
    precision highp float;
    varying vec2 uv;
    uniform sampler2D art;
    void main(){ gl_FragColor=texture2D(art,uv); }`,
  )
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
  gl.useProgram(program)
  const vertices = []
  for (let y = 0; y < 1254; y = y < 384 ? y + 12 : 1254) {
    const bottom = y < 384 ? y + 12 : 1254
    for (let x = 0; x < 1254; x = x < 480 ? x + 12 : 1254) {
      const right = x < 480 ? x + 12 : 1254
      vertices.push(x, y, right, y, x, bottom, x, bottom, right, y, right, bottom)
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW)
  const point = gl.getAttribLocation(program, 'point')
  gl.enableVertexAttribArray(point)
  gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, actor)
  const time = gl.getUniformLocation(program, 'time')
  function draw(seconds) {
    gl.uniform1f(time, seconds)
    gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 2)
  }
  draw(0)
  if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) return
  gl.enable(gl.SCISSOR_TEST)
  gl.scissor(0, 1254 - 384, 480, 384)
  canvas.addEventListener('webglcontextlost', () => {
    canvas.remove()
    actor.style.visibility = ''
  })
  actor.after(canvas)
  actor.style.visibility = 'hidden'
  return (seconds) => {
    if (canvas.isConnected) draw(seconds)
  }
}
