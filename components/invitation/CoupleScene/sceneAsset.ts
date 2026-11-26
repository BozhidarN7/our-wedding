import { Mesh, SkinnedMesh } from 'three';
import { type GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export type SceneAsset = { model: Promise<GLTF>; dispose: () => void };

export function loadSceneAsset(): SceneAsset {
  const abort = new AbortController();
  const model = (async () => {
    const response = await fetch('/couple/couple-blockout-v4.glb', {
      signal: abort.signal,
    });
    if (!response.ok) throw new Error('Couple model unavailable');
    const bytes = await response.arrayBuffer();
    // The self-contained fixture needs no decoder or remote assets.
    return new GLTFLoader().parseAsync(bytes, '/couple/');
  })();

  return {
    model,
    dispose() {
      abort.abort();
      void model.then(
        ({ scene }) => {
          scene.traverse((object) => {
            if (!(object instanceof Mesh)) return;
            if (object instanceof SkinnedMesh) object.skeleton.dispose();
            object.geometry.dispose();
            const materials = Array.isArray(object.material)
              ? object.material
              : [object.material];
            for (const material of materials) material.dispose();
          });
        },
        () => {},
      );
    },
  };
}
