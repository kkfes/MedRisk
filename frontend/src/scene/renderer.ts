import { CELL_BYTES, CELL_COUNT, POSITION_RANGE, RADIUS_RANGE } from './cells'

/** Where a shape stands: the middle and half of the size of its box, in CSS pixels. */
export interface Place {
  x: number
  y: number
  scale: number
  /** The turn of the shape around the vertical and the horizontal axis. */
  yaw: number
  pitch: number
}

export interface Frame {
  from: string
  to: string
  /** 0 shows the first shape, 1 the second. */
  progress: number
  fromPlace: Place
  toPlace: Place
  /** How far the box has gone from the first place to the second. */
  travel: number
  time: number
  /** The pointer in CSS pixels and how strongly the cells give way to it. */
  pointer: { x: number; y: number; strength: number }
  /** The shape that beats like a heart. */
  beating: string
}

const VERTEX = `#version 300 es
precision highp float;

layout(location = 0) in vec3 positionA;
layout(location = 1) in float radiusA;
layout(location = 2) in vec4 normalA;
layout(location = 3) in vec3 colourA;
layout(location = 4) in vec3 positionB;
layout(location = 5) in float radiusB;
layout(location = 6) in vec4 normalB;
layout(location = 7) in vec3 colourB;

uniform vec2 viewport;
uniform float density;
uniform float progress;
uniform float time;
uniform vec3 place;    // x, y and scale of both shapes on their way
uniform vec4 turn;     // sine and cosine are taken here: yaw A, pitch A, yaw B, pitch B
uniform vec2 beating;  // 1 for the shape that beats
uniform vec3 pointer;

out vec3 colour;
out vec3 surface;
out float shade;

const float CAMERA = 1500.0;

float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }

vec3 rotate(vec3 p, float yaw, float pitch) {
  float c = cos(yaw), s = sin(yaw);
  p = vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x);
  c = cos(pitch); s = sin(pitch);
  return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z);
}

// Two beats close together, then a rest. The wave runs up from the tip into the vessels.
float beat(float at) {
  float t = fract(at);
  return exp(-pow((t - 0.12) / 0.055, 2.0)) + 0.55 * exp(-pow((t - 0.34) / 0.07, 2.0));
}

void main() {
  float seed = hash(float(gl_VertexID) + 1.0);
  float other = hash(float(gl_VertexID) + 77.7);

  // Every cell leaves at its own moment.
  float t = smoothstep(0.0, 1.0, clamp(progress * 1.7 - seed * 0.7, 0.0, 1.0));

  vec3 a = positionA * ${POSITION_RANGE.toFixed(1)};
  vec3 b = positionB * ${POSITION_RANGE.toFixed(1)};
  vec3 na = normalA.xyz;
  vec3 nb = normalB.xyz;
  a += na * beating.x * 0.045 * beat(time * 0.95 - (a.y + 1.0) * 0.09);
  b += nb * beating.y * 0.045 * beat(time * 0.95 - (b.y + 1.0) * 0.09);
  a = rotate(a, turn.x, turn.y);
  b = rotate(b, turn.z, turn.w);
  na = rotate(na, turn.x, turn.y);
  nb = rotate(nb, turn.z, turn.w);

  vec3 local = mix(a, b, t);
  // On the way the cells flow in curls instead of straight lines.
  float loose = sin(t * 3.14159);
  vec3 flow = vec3(
    sin(local.y * 2.6 + time * 0.5 + other * 2.0),
    sin(local.z * 2.4 + local.x * 1.7 + time * 0.4 + seed * 2.0),
    cos(local.x * 2.8 + time * 0.45 + other * 3.0)
  );
  local += flow * loose * (0.22 + 0.42 * other);
  local += flow.yzx * 0.004;

  vec3 world = vec3(place.xy, 0.0) + vec3(local.x, -local.y, local.z) * place.z;

  vec2 away = world.xy - pointer.xy;
  float reach = place.z * 0.34;
  float push = pow(max(0.0, 1.0 - length(away) / reach), 2.0) * pointer.z;
  world.xy += normalize(away + 0.001) * push * reach * 0.55;
  world.z += push * reach * 0.5 * (other - 0.2);

  float radius = mix(radiusA, radiusB, t) * ${RADIUS_RANGE.toFixed(2)} * place.z * (1.0 + 0.25 * loose);

  // The middle of the window is the vanishing point. At depth 0 a unit is a pixel.
  float w = max(0.15, 1.0 - world.z / CAMERA);
  vec2 centred = world.xy - viewport * 0.5;
  gl_Position = vec4(
    centred.x * 2.0 / viewport.x,
    -centred.y * 2.0 / viewport.y,
    -world.z / 4000.0 * w,
    w
  );
  gl_PointSize = 2.0 * radius * density / w;

  colour = mix(colourA, colourB, t);
  surface = normalize(mix(na, nb, t) + vec3(0.0, 0.0, 0.001));
  shade = mix(mix(normalA.w, normalB.w, t), 1.0, loose);
}
`

const FRAGMENT = `#version 300 es
precision highp float;

in vec3 colour;
in vec3 surface;
in float shade;
out vec4 result;

const vec3 LIGHT = normalize(vec3(-0.45, 0.75, 0.6));

void main() {
  vec2 at = gl_PointCoord * 2.0 - 1.0;
  float r = length(at);
  float edge = fwidth(r);
  float cover = 1.0 - smoothstep(1.0 - edge * 1.5, 1.0, r);
  if (cover <= 0.0) discard;

  // A flat point is lit as a ball, and the ball leans towards the surface it is part of.
  vec3 ball = vec3(at.x, -at.y, sqrt(max(0.0, 1.0 - r * r)));
  vec3 normal = normalize(ball * 0.8 + surface * 0.7);

  float light = max(0.0, dot(normal, LIGHT));
  float sky = 0.5 + 0.5 * normal.y;
  vec3 deep = colour * colour * 0.75;
  vec3 lit = mix(deep, colour, 0.35 + 0.65 * shade) * (0.5 + 0.28 * sky + 0.5 * light);
  float shine = pow(max(0.0, dot(ball, normalize(LIGHT + vec3(0.0, 0.0, 1.0)))), 36.0);
  float rim = pow(1.0 - max(0.0, surface.z), 3.0);
  lit += vec3(0.32) * shine * shade + vec3(0.75, 0.9, 1.0) * rim * 0.16;
  result = vec4(lit, cover);
}
`

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type)
  if (!shader) throw new Error('The browser gave no shader.')
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) ?? 'The shader was not compiled.')
  }
  return shader
}

const UNIFORMS = [
  'viewport',
  'density',
  'progress',
  'time',
  'place',
  'turn',
  'beating',
  'pointer',
] as const

/**
 * Draws the cells: one draw call of WebGL 2 for all of them, without a library.
 * The page needs one effect only, and this keeps the download small.
 */
export class CellRenderer {
  private readonly gl: WebGL2RenderingContext
  private readonly uniforms: Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>
  private readonly shapes = new Map<string, WebGLBuffer>()
  private readonly canvas: HTMLCanvasElement
  private width = 1
  private height = 1
  private density = 1

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
      // Without a graphics card the still pictures are the better page.
      failIfMajorPerformanceCaveat: true,
    })
    if (!gl) throw new Error('WebGL 2 is not available.')
    this.gl = gl

    const program = gl.createProgram()
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX))
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT))
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) ?? 'The program was not linked.')
    }
    gl.useProgram(program)
    this.uniforms = Object.fromEntries(
      UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)]),
    ) as typeof this.uniforms

    gl.enable(gl.DEPTH_TEST)
    // Smooth edges of the cells without sorting them by depth.
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE)
    gl.clearColor(0, 0, 0, 0)
  }

  resize(width: number, height: number, density: number): void {
    this.width = width
    this.height = height
    this.density = density
    this.canvas.width = Math.round(width * density)
    this.canvas.height = Math.round(height * density)
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height)
  }

  has(name: string): boolean {
    return this.shapes.has(name)
  }

  setShape(name: string, cells: ArrayBuffer): void {
    const { gl } = this
    const buffer = this.shapes.get(name) ?? gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, cells, gl.STATIC_DRAW)
    this.shapes.set(name, buffer)
  }

  private bind(name: string, first: number): void {
    const { gl } = this
    gl.bindBuffer(gl.ARRAY_BUFFER, this.shapes.get(name) ?? null)
    const attribute = (index: number, size: number, type: number, offset: number) => {
      gl.enableVertexAttribArray(first + index)
      gl.vertexAttribPointer(first + index, size, type, true, CELL_BYTES, offset)
    }
    attribute(0, 3, gl.SHORT, 0)
    attribute(1, 1, gl.UNSIGNED_SHORT, 6)
    attribute(2, 4, gl.BYTE, 8)
    attribute(3, 3, gl.UNSIGNED_BYTE, 12)
  }

  clear(): void {
    this.gl.clear(this.gl.COLOR_BUFFER_BIT | this.gl.DEPTH_BUFFER_BIT)
  }

  draw(frame: Frame): void {
    const { gl, uniforms } = this
    const { fromPlace: a, toPlace: b, travel } = frame
    const mix = (from: number, to: number) => from + (to - from) * travel
    this.bind(frame.from, 0)
    this.bind(frame.to, 4)
    gl.uniform2f(uniforms.viewport, this.width, this.height)
    gl.uniform1f(uniforms.density, this.density)
    gl.uniform1f(uniforms.progress, frame.progress)
    gl.uniform1f(uniforms.time, frame.time)
    gl.uniform3f(uniforms.place, mix(a.x, b.x), mix(a.y, b.y), mix(a.scale, b.scale))
    gl.uniform4f(uniforms.turn, a.yaw, a.pitch, b.yaw, b.pitch)
    gl.uniform2f(
      uniforms.beating,
      frame.from === frame.beating ? 1 : 0,
      frame.to === frame.beating ? 1 : 0,
    )
    gl.uniform3f(uniforms.pointer, frame.pointer.x, frame.pointer.y, frame.pointer.strength)
    this.clear()
    gl.drawArrays(gl.POINTS, 0, CELL_COUNT)
  }

  dispose(): void {
    this.shapes.forEach((buffer) => this.gl.deleteBuffer(buffer))
    this.shapes.clear()
  }
}
