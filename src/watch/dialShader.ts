import { CanvasTexture, MeshPhysicalMaterial, SRGBColorSpace } from 'three'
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
  float glint = pow(cos2,6.);
  float secondary = pow(1.0 - cos2, 10.);
  float strength = 0.58 + 0.54*cos2 + 0.68*glint + 0.41*secondary;
  outgoingLight *= mix(1.,strength,smoothstep(.01,.12,rDial));
`

export function dialMaterial(c:Config, ink:HTMLCanvasElement) {
  const sun = c.finish === 'Sunburst'
  const lacquer = c.finish === 'Lacquer'
  const material = new MeshPhysicalMaterial({
    map: printedTexture(ink),
    color: 0xffffff,
    roughness: sun ? 0.48 : lacquer ? 0.26 : 0.85,
    metalness: sun ? 0.47 : 0.02,
    clearcoat: lacquer ? 0.58 : 0,
    clearcoatRoughness: 0.12,
  })
  material.customProgramCacheKey = () => 'vellune-'+c.finish
  material.onBeforeCompile = shader => {
    const decl = 'varying vec3 tangentDial;\nvarying vec3 bitangentDial;\n'
    shader.vertexShader = decl + shader.vertexShader.replace('#include <begin_vertex>', `
      tangentDial = normalize(normalMatrix * vec3(1.,0.,0.));
      bitangentDial = normalize(normalMatrix * vec3(0.,1.,0.));
      #include <begin_vertex>
    `)
    shader.fragmentShader = decl + shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec2 pDial = 2. * vMapUv - 1.;
      float rDial = length(pDial);
      ${sun ? sunburst : ''}
      outgoingLight *= 1. - .13*smoothstep(.82,1.,rDial) - .36*smoothstep(.96,1.,rDial);
      #include <opaque_fragment>
    `)
  }
  return material
}
