import {
  MathUtils,
  Mesh,
  type Object3D,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
  Vector3,
} from 'three';

export const contactShadowRadius = 0.46;

export function createContactShadow(model: Object3D) {
  const groom = model.getObjectByName('Groom_root');
  const bride = model.getObjectByName('Bride_root');
  if (!groom || !bride) throw new Error('Missing couple roots');
  const point = new Vector3();
  const uniforms = {
    groom: { value: new Vector2() },
    bride: { value: new Vector2() },
    approach: { value: 0 },
    floorX: { value: new Vector2() },
  };
  const mesh = new Mesh(
    new PlaneGeometry(1, 1.8),
    new ShaderMaterial({
      uniforms,
      vertexShader: `
        uniform vec2 floorX;
        varying vec2 floorPoint;
        void main() {
          floorPoint = vec2(position.x * floorX.x + floorX.y, position.y);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform vec2 groom, bride;
        uniform float approach;
        varying vec2 floorPoint;
        float spot(vec2 center, vec2 radii) {
          return 1.0 - smoothstep(0.0, 1.0, length((floorPoint - center) / radii));
        }
        void main() {
          float paired = spot(vec2(0.0), vec2(0.86, 0.58));
          vec2 radii = vec2(${contactShadowRadius}, 0.48);
          float individual = max(spot(groom, radii), spot(bride, radii));
          gl_FragColor = vec4(0.31, 0.20, 0.17, 0.21 * mix(paired, individual, approach));
        }`,
      transparent: true,
      depthWrite: false,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;

  return {
    mesh,
    sample(seek: number, stageX: number) {
      uniforms.approach.value = 1 - MathUtils.smoothstep(seek, 0.68, 0.86);
      const right = 2.4;
      let left = -right;
      if (uniforms.approach.value) {
        groom.getWorldPosition(point);
        uniforms.groom.value.set(point.x - stageX, -point.z);
        left = Math.min(left, uniforms.groom.value.x - contactShadowRadius);
        bride.getWorldPosition(point);
        uniforms.bride.value.set(point.x - stageX, -point.z);
      }
      mesh.position.x = (left + right) / 2;
      mesh.scale.x = right - left;
      uniforms.floorX.value.set(mesh.scale.x, mesh.position.x);
    },
    dispose() {
      mesh.geometry.dispose();
      mesh.material.dispose();
    },
  };
}
