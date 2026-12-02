'use client';

import { createRoot, extend, useFrame } from '@react-three/fiber';
import { type RefObject, useEffect, useRef } from 'react';
import {
  AnimationMixer,
  DirectionalLight,
  Group,
  HemisphereLight,
  LoopOnce,
  OrthographicCamera,
  SkinnedMesh,
  WebGLRenderer,
} from 'three';
import { createContactShadow } from './contactShadow';
import { entranceFrame, entranceFraming } from './entranceFraming';
import { type SceneAsset, loadSceneAsset } from './sceneAsset';
import { watchStoryScroll } from './storyScroll';
import {
  type StoryProfile,
  advanceEntrance,
  clips,
  entranceClaspTime,
  entranceDuration,
  storyTimeline,
} from '@/components/invitation/CoupleMotion/storyTimeline';

extend({ DirectionalLight, HemisphereLight });

type CoupleSceneProps = {
  profile: StoryProfile;
  element: HTMLElement;
  scope: HTMLElement;
  asset: RefObject<SceneAsset | null>;
  entrance: RefObject<number | null>;
  onClasp: () => void;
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
  profile,
  element,
  scope,
  asset,
  entrance,
  onClasp,
  onFailure,
  onFrame,
}: CoupleSceneProps) {
  const surface = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = surface.current;
    if (!host) return;
    const wide = profile === 'wide';
    const framing = wide
      ? element.querySelector<HTMLElement>('[data-couple-framing]')
      : null;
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
    let entranceVisible = false;
    let offsetY = 0;
    let lastEntranceFrame: number | undefined;
    let pose = storyTimeline(profile, 'welcome', 0);
    const camera = Object.assign(
      new OrthographicCamera(-1, 1, 1, -1, 0.1, 20),
      { manual: true },
    );

    canvas.addEventListener('webglcontextlost', onFailure);

    async function initialize() {
      const context = canvas.getContext('webgl2', {
        alpha: true,
        antialias: true,
      });
      if (!context) {
        onFailure();
        return;
      }

      await root.configure({
        gl: () => {
          renderer = new WebGLRenderer({ canvas, context });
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
        profile,
        (next, isEntranceVisible, nextOffsetY) => {
          if (next.clip !== 'entrance' || entrance.current !== null)
            entrance.current = advanceEntrance(
              entrance.current ?? 0,
              next.clip,
            );
          const changed =
            next.clip !== pose.clip ||
            next.seek !== pose.seek ||
            next.camera.height !== pose.camera.height ||
            next.camera.width !== pose.camera.width ||
            next.camera.y !== pose.camera.y ||
            nextOffsetY !== offsetY;
          const enteringView =
            isEntranceVisible &&
            !entranceVisible &&
            (entrance.current ?? 0) < entranceDuration;
          if (!isEntranceVisible) lastEntranceFrame = undefined;
          if (changed || enteringView) store?.getState().invalidate();
          entranceVisible = isEntranceVisible;
          offsetY = nextOffsetY;
          pose = next;
        },
      );
      asset.current ??= loadSceneAsset();
      const model = await asset.current.model;
      if (retired) return;

      const stage = new Group();
      const groom = model.scene.getObjectByName('GroomRig');
      if (!groom) throw new Error('Missing groom rig');
      const groomRestX = groom.position.x;
      const shadow = createContactShadow(model.scene);
      stage.add(shadow.mesh, model.scene);
      mixer = new AnimationMixer(model.scene);
      releaseStage = () => {
        stage.remove(model.scene);
        groom.position.x = groomRestX;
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
      const strideDuration =
        actions.get('entrance')!.getClip().duration * 1000 - entranceDuration;
      if (strideDuration <= 0) throw new Error('Missing groom lead-in');

      const draw: Parameters<typeof useFrame>[0] = ({
        gl,
        invalidate,
        scene,
        size,
      }) => {
        if (retired) return;
        try {
          const opening = pose.clip === 'entrance';
          // The canvas is viewport-wide; keep the portrait aligned to the artwork area.
          const scale = Math.max(
            pose.camera.height / size.height,
            pose.camera.width / framingWidth,
          );
          const left = -framingCenter * scale;
          const right = (size.width - framingCenter) * scale;
          const framing = opening
            ? entranceFraming(left, right, pose.stageX, strideDuration)
            : null;
          if (framing) entrance.current ??= framing.start;
          let entranceTime = entrance.current ?? entranceDuration;
          const beforeClasp = entranceTime < entranceClaspTime;
          const playing =
            opening && entranceVisible && entranceTime < entranceDuration;
          if (playing) {
            const now = performance.now();
            if (lastEntranceFrame !== undefined)
              entrance.current = entranceTime = advanceEntrance(
                entranceTime,
                pose.clip,
                now - lastEntranceFrame,
              );
            lastEntranceFrame = now;
          }
          const seek = opening
            ? Math.max(0, entranceTime / entranceDuration)
            : pose.seek;
          const frame =
            framing &&
            entranceFrame(entranceTime, strideDuration, framing.center, seek);
          groom.position.x = groomRestX + (frame?.groomOffset ?? 0);
          for (const [name, action] of actions) {
            action.setEffectiveWeight(name === pose.clip ? 1 : 0);
            if (name === pose.clip)
              action.time = frame?.clipTime ?? seek * action.getClip().duration;
          }
          mixer?.update(0);
          stage.position.x = pose.stageX;
          shadow.sample(opening ? seek : 1, pose.stageX);
          const center = frame?.center ?? 0;
          const halfHeight = (scale * size.height) / 2;
          camera.left = left;
          camera.right = right;
          camera.top = halfHeight + offsetY * scale;
          camera.bottom = -halfHeight + offsetY * scale;
          camera.position.set(center, pose.camera.y + 0.48, 4);
          camera.lookAt(center, pose.camera.y, 0);
          camera.updateProjectionMatrix();
          gl.render(scene, camera);
          if (beforeClasp && entranceTime >= entranceClaspTime) onClasp();
          if (!drawn) {
            drawn = true;
            frameRequest = requestAnimationFrame(onFrame);
          }
          if (playing && entranceTime < entranceDuration) invalidate();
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
  }, [asset, element, entrance, onClasp, onFailure, onFrame, profile, scope]);

  return <div ref={surface} style={{ position: 'absolute', inset: 0 }} />;
}
