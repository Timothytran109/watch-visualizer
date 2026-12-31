import { CanvasTexture, MeshPhysicalMaterial, SRGBColorSpace, type MeshPhysicalMaterialParameters } from 'three'
import type { Config } from '../config'

export function printedTexture(canvas:HTMLCanvasElement) {
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

// The fine rays are baked into the mipmapped ink map. The broad specular lobes
// instead follow the half-vector of the camera and the first studio key light.
const sunburst = /* glsl */ `
  vec3 key = vec3(-0.7,0.5,1.);
  #if NUM_DIR_LIGHTS > 0
    key = directionalLights[0].direction;
  #endif
  vec3 halfDir = normalize(key + normalize(vViewPosition));
  vec3 axis = normalize(tangentDial * pDial.x + bitangentDial * pDial.y + vec3(.00001));
  vec3 lateral = normalize(cross(normal,axis));
  float projected = dot(halfDir,lateral);
  float along = dot(halfDir,axis);
  float cos2 = projected*projected / max(.0001,projected*projected + along*along);
  float glint = pow(cos2,7.);
  float secondary = pow(1.0 - cos2, 8.);
  float strength = 0.32 + 0.35*cos2 + 0.99*glint + 0.78*secondary;
  outgoingLight *= mix(1.,strength,smoothstep(.01,.12,rDial));
`

// Turn a 16-lobe rosette through a succession of shallow, phase-shifted
// grooves. Perturb the actual lighting normal so highlights follow the camera.
const guilloche = /* glsl */ `
  vec2 dialXY = 2. * vMapUv - 1.;
  float radius = length(dialXY);
  vec2 radial = dialXY / max(radius,.00001);
  float petal = 16. * atan(dialXY.y, dialXY.x + .000001) + 13. * radius;
  float phase = 220. * radius + 6. * radius * cos(petal);
  vec2 slope = radial * (1. - .36 * radius * sin(petal))
             - vec2(-radial.y,radial.x) * .44 * sin(petal);
  float mask = smoothstep(.018,.06,radius) * (1. - smoothstep(.865,.881,radius));
  float visibility = mask * (1. - smoothstep(1.3,3.8,fwidth(phase)));
  vec3 tool = tangentDial * slope.x + bitangentDial * slope.y;
  normal = normalize(normal + tool * (.26 * sin(phase) + .064 * sin(phase*2.)) * visibility);
  diffuseColor.rgb *= 1. - .22 * visibility * (.5 + .5*cos(phase));
`

// Raised square pads with beveled sides, separated by narrow grooves.
const waffleGrid = /* glsl */ `
  vec2 waffleDial = 2. * vMapUv - 1.;
  vec2 waffleXY = 14. * waffleDial;
  vec2 waffleLocal = fract(waffleXY) - .5;
  vec2 waffleEdge = 2. * abs(waffleLocal);
  float waffleMask = (1. - smoothstep(.865,.881,length(waffleDial)))
    * (1. - smoothstep(.3,.9,max(fwidth(waffleXY.x),fwidth(waffleXY.y))));
  vec2 waffleSlope = sign(waffleLocal) * smoothstep(vec2(.58),vec2(.76),waffleEdge)
    * (1. - smoothstep(vec2(.92),vec2(1.),waffleEdge));
  normal = normalize(normal + (tangentDial*waffleSlope.x + bitangentDial*waffleSlope.y) * .55 * waffleMask);
  diffuseColor.rgb *= 1. - .25 * waffleMask * smoothstep(.78,.96,max(waffleEdge.x,waffleEdge.y));
`

// These effects scale the lit color, so dark print stays dark.
const nacre = /* glsl */ `
  vec3 nacreView = normalize(vViewPosition);
  float nacreWave = .35*sin(5.*pDial.x + 2.6*sin(3.*pDial.y)) + .25*sin(7.*pDial.y - 3.*pDial.x)
    + 1.3*dot(nacreView,tangentDial) + .9*dot(nacreView,bitangentDial);
  vec3 nacreHue = .5 + .5*cos(6.28318*(nacreWave + vec3(0.,.33,.67)));
  outgoingLight *= .88 + .26*nacreHue;
`

const sparkle = /* glsl */ `
  vec3 flakeKey = vec3(-.7,.5,1.);
  #if NUM_DIR_LIGHTS > 0
    flakeKey = directionalLights[0].direction;
  #endif
  vec2 flakeGrid = 90. * pDial;
  vec2 flakeCell = floor(flakeGrid);
  vec2 flakeRandom = fract(sin(vec2(dot(flakeCell,vec2(127.1,311.7)),dot(flakeCell,vec2(269.5,183.3)))) * 43758.5453);
  vec3 flakeNormal = normalize(normal + .7*(tangentDial*(flakeRandom.x-.5) + bitangentDial*(flakeRandom.y-.5)));
  vec3 flakeHalf = normalize(normalize(flakeKey) + normalize(vViewPosition));
  float flakeShape = 1. - smoothstep(.12,.45,length(fract(flakeGrid)-.5));
  float flakeFade = 1. - smoothstep(.45,1.1,max(fwidth(flakeGrid.x),fwidth(flakeGrid.y)));
  outgoingLight *= 1. + 6.*flakeShape*flakeFade*pow(max(dot(flakeNormal,flakeHalf),0.),90.);
`

const surfaces:Partial<Record<Config['finish'],MeshPhysicalMaterialParameters>> = {
  Meteorite:{roughness:.43,metalness:.55},
  'Mother of pearl':{roughness:.34,metalness:.08,clearcoat:.65},
  Enamel:{roughness:.2,metalness:0,clearcoat:1,clearcoatRoughness:.04},
  Skeleton:{roughness:.42,metalness:.6},
  Aventurine:{roughness:.3,metalness:.15,clearcoat:.85,clearcoatRoughness:.06},
  Waffle:{roughness:.45,metalness:.4},
}

export function dialMaterial(c:Config, ink:HTMLCanvasElement) {
  const sun = c.finish === 'Sunburst'
  const lacquer = c.finish === 'Lacquer'
  const engraved = c.finish === 'Guilloché'
  const linen = c.finish === 'Linen'
  const stardust = c.finish === 'Stardust'
  const frost = c.finish === 'Frost'
  const stone = c.finish === 'Stone'
  const material = new MeshPhysicalMaterial({
    map: printedTexture(ink),
    color: 0xffffff,
    roughness: sun ? 0.54 : lacquer ? 0.26 : engraved ? 0.4 : linen ? 0.6 : stardust ? 0.42 : frost ? 0.72 : stone ? 0.5 : 0.85,
    metalness: sun ? 0.47 : engraved ? 0.5 : linen ? 0.29 : stardust ? 0.35 : frost ? 0.22 : 0.02,
    clearcoat: lacquer ? 0.58 : stardust ? 0.3 : stone ? 0.35 : 0,
    clearcoatRoughness: 0.12,
    ...surfaces[c.finish],
  })
  material.customProgramCacheKey = () => 'vellune-'+c.finish
  material.onBeforeCompile = shader => {
    const decl = 'varying vec3 tangentDial;\nvarying vec3 bitangentDial;\n'
    shader.vertexShader = decl + shader.vertexShader.replace('#include <begin_vertex>', `
      tangentDial = normalize(normalMatrix * vec3(1.,0.,0.));
      bitangentDial = normalize(normalMatrix * vec3(0.,1.,0.));
      #include <begin_vertex>
    `)
    if (engraved || c.finish === 'Waffle') shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n'+(engraved ? guilloche : waffleGrid)
    )
    shader.fragmentShader = decl + shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec2 pDial = 2. * vMapUv - 1.;
      float rDial = length(pDial);
      ${sun ? sunburst : c.finish === 'Mother of pearl' ? nacre : c.finish === 'Aventurine' ? sparkle : ''}
      outgoingLight *= 1. - .23*smoothstep(.77,1.,rDial) - .39*smoothstep(.96,1.,rDial);
      #include <opaque_fragment>
    `)
  }
  return material
}
