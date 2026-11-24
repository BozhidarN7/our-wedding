'use client';

import { createRoot, extend, useFrame } from '@react-three/fiber';
import { type RefObject, useEffect, useRef } from 'react';
import {
  AnimationMixer,
  DirectionalLight,
  Group,
  HemisphereLight,
  LoopOnce,
  MathUtils,
  Mesh,
  OrthographicCamera,
  SkinnedMesh,
  WebGLRenderer,
} from 'three';
import { type GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createContactShadow } from './contactShadow';
import { watchStoryScroll } from './storyScroll';
import {
  type SlotName,
  advanceEntrance,
  clips,
  entranceDuration,
  storyTimeline,
} from '@/components/invitation/CoupleMotion/storyTimeline';

const modelUrl = '/couple/couple-blockout-v4.glb';
const openingGroomX = -1.23;
const openingBrideX = 1.2;
const openingClearance = 0.32;

extend({ DirectionalLight, HemisphereLight });

export type SceneAsset = { model: Promise<GLTF>; dispose: () => void };

function loadAsset(): SceneAsset {
  const abort = new AbortController();
  const model = (async () => {
    const response = await fetch(modelUrl, { signal: abort.signal });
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

type CoupleSceneProps = {
  slot: SlotName;
  element: HTMLElement;
  scope: HTMLElement;
  asset: RefObject<SceneAsset | null>;
  entrance: RefObject<number>;
  onFailure: () => void;
  onFrame: () => void;
};

function SceneContents({
  stage,
  draw,
}: {
  stage: Group;
  draw: Parameters<typeof useFrame>[0];
}) {
  useFrame(draw, 1);
  return (
    <>
      <primitive object={stage} />
      <hemisphereLight args={['#fff6eb', '#c8b7a9', 2.1]} />
      <directionalLight color="#fff4e4" intensity={2.1} position={[-2, 4, 4]} />
    </>
  );
}

export function CoupleScene({
  slot,
  element,
  scope,
  asset,
  entrance,
  onFailure,
  onFrame,
}: CoupleSceneProps) {
  const surface = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = surface.current;
    if (!host) return;
    const wide = slot === 'wide';
    const vignette = slot === 'arrival' || slot === 'closing';
    const framing = element.querySelector<HTMLElement>('[data-couple-framing]');
    const canvas = document.createElement('canvas');
    canvas.style.display = 'block';
    host.append(canvas);
    const root = createRoot(canvas);
    let renderer: WebGLRenderer | undefined;
    let store: ReturnType<typeof root.render> | undefined;
    let mixer: AnimationMixer | undefined;
    let releaseScroll: (() => void) | undefined;
    let releaseStage: (() => void) | undefined;
    let retired = false;
    let initializing = false;
    let drawn = false;
    let frameRequest = 0;
    let width = 0;
    let height = 0;
    let framingWidth = 0;
    let framingCenter = 0;
    let visible = false;
    let entranceVisible = false;
    let lastEntranceFrame: number | undefined;
    let pose = storyTimeline(wide ? 'wide' : 'compact', 'welcome', 0);
    const camera = Object.assign(
      new OrthographicCamera(-1, 1, 1, -1, 0.1, 20),
      { manual: true },
    );

    canvas.addEventListener('webglcontextlost', onFailure);

    async function initialize() {
      await root.configure({
        gl: () => {
          renderer = new WebGLRenderer({
            canvas,
            alpha: true,
            antialias: true,
          });
          return renderer;
        },
        size: { width, height, top: 0, left: 0 },
        camera,
        frameloop: 'demand',
        dpr: [1, wide ? 1.5 : 1.25],
      });
      if (retired) return;
      releaseScroll = watchStoryScroll(
        scope,
        element,
        slot,
        (next, isVisible, isEntranceVisible) => {
          entrance.current = advanceEntrance(entrance.current, next.clip);
          const changed =
            next.clip !== pose.clip ||
            next.seek !== pose.seek ||
            next.stageX !== pose.stageX ||
            next.camera.height !== pose.camera.height ||
            next.camera.y !== pose.camera.y;
          const enteringView =
            isEntranceVisible &&
            !entranceVisible &&
            entrance.current < entranceDuration;
          if (!isEntranceVisible) lastEntranceFrame = undefined;
          if (isVisible && (!visible || changed || enteringView))
            store?.getState().invalidate();
          visible = isVisible;
          entranceVisible = isEntranceVisible;
          pose = next;
        },
      );
      asset.current ??= loadAsset();
      const model = await asset.current.model;
      if (retired) return;

      const stage = new Group();
      const shadow = createContactShadow(model.scene);
      stage.add(shadow.mesh, model.scene);
      mixer = new AnimationMixer(model.scene);
      releaseStage = () => {
        stage.remove(model.scene);
        mixer?.stopAllAction();
        mixer?.uncacheRoot(model.scene);
        shadow.dispose();
      };
      const actions = new Map(
        clips.map((name) => {
          const clip = model.animations.find(
            ({ name: clipName }) => name === clipName,
          );
          if (!clip || !mixer) throw new Error(`Missing couple clip: ${name}`);
          const action = mixer.clipAction(clip).setLoop(LoopOnce, 1).play();
          action.paused = true;
          return [name, action] as const;
        }),
      );
      model.scene.traverse((object) => {
        if (object instanceof SkinnedMesh) object.frustumCulled = false;
      });

      const draw: Parameters<typeof useFrame>[0] = ({
        gl,
        invalidate,
        scene,
        size,
      }) => {
        if (retired || (!visible && drawn)) return;
        try {
          const opening = pose.clip === 'entrance';
          const playing =
            opening && entranceVisible && entrance.current < entranceDuration;
          if (playing) {
            const now = performance.now();
            if (lastEntranceFrame !== undefined)
              entrance.current = advanceEntrance(
                entrance.current,
                pose.clip,
                now - lastEntranceFrame,
              );
            lastEntranceFrame = now;
          }
          const seek = opening
            ? entrance.current / entranceDuration
            : pose.seek;
          for (const [name, action] of actions) {
            action.setEffectiveWeight(name === pose.clip ? pose.weight : 0);
            if (name === pose.clip)
              action.time = seek * action.getClip().duration;
          }
          mixer?.update(0);
          stage.position.x = pose.stageX;
          shadow.sample(opening ? seek : 1, pose.stageX);
          // The canvas is viewport-wide; project into the CSS-defined safe artwork area.
          const scale = Math.max(
            pose.camera.height / size.height,
            pose.camera.width / framingWidth,
          );
          const halfHeight = (scale * size.height) / 2;
          camera.left = -framingCenter * scale;
          camera.right = (size.width - framingCenter) * scale;
          camera.top = halfHeight;
          camera.bottom = -halfHeight;
          let center = 0;
          if (opening && seek < 0.62) {
            // Frame the groom inside the safe lane and keep the bride beyond the canvas edge.
            const start = Math.min(
              0,
              pose.stageX +
                openingGroomX -
                openingClearance +
                (framingWidth * scale) / 2,
              pose.stageX + openingBrideX - openingClearance - camera.right,
            );
            center = start * (1 - MathUtils.smoothstep(seek, 0, 0.62));
          }
          camera.position.set(
            center,
            pose.camera.y + (vignette ? 0.12 : 0.48),
            4,
          );
          camera.lookAt(center, pose.camera.y, 0);
          camera.updateProjectionMatrix();
          gl.render(scene, camera);
          if (!drawn) {
            drawn = true;
            frameRequest = requestAnimationFrame(onFrame);
          }
          if (playing && entrance.current < entranceDuration) invalidate();
        } catch {
          onFailure();
        }
      };
      store = root.render(<SceneContents stage={stage} draw={draw} />);
      store.getState().setSize(width, height);
    }

    const resize = new ResizeObserver(([{ contentRect }]) => {
      if (retired || !contentRect.width || !contentRect.height) return;
      ({ width, height } = contentRect);
      framingWidth = framing?.clientWidth || width;
      framingCenter = (framing?.offsetLeft ?? 0) + framingWidth / 2;
      if (store) store.getState().setSize(width, height);
      if (initializing) return;
      initializing = true;
      void initialize().catch(() => {
        if (!retired) onFailure();
      });
    });
    resize.observe(host);

    return () => {
      retired = true;
      resize.disconnect();
      releaseScroll?.();
      releaseStage?.();
      cancelAnimationFrame(frameRequest);
      canvas.removeEventListener('webglcontextlost', onFailure);
      // R3F defers its teardown; free the real context before a compact handoff.
      renderer?.dispose();
      renderer?.forceContextLoss();
      root.unmount();
      canvas.remove();
    };
  }, [asset, element, entrance, onFailure, onFrame, scope, slot]);

  return <div ref={surface} style={{ position: 'absolute', inset: 0 }} />;
}
