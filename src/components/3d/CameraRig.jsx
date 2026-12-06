import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import { prefersReducedMotion } from './sceneContext';

/**
 * Cinematic camera for a realm. On mount GSAP flies from a high wide shot to the
 * resting pose (power3.out ~2.5s); afterwards the camera drifts with damped pointer
 * parallax plus slow idle "breathing". Reads R3F's pointer (the Canvas listens on the
 * document, so no React re-render happens on mouse move).
 */
export default function CameraRig({ position, target, fov = 50, parallax = 1.4, fromHeight = 16, fromDistance = 26 }) {
  const camera = useThree((s) => s.camera);
  const pointer = useThree((s) => s.pointer);
  const reduced = useRef(prefersReducedMotion());

  // Everything the frame loop touches is preallocated.
  const rig = useRef(null);
  if (!rig.current) {
    rig.current = {
      base: new THREE.Vector3(),
      look: new THREE.Vector3(),
      tmp: new THREE.Vector3(),
      mx: 0,
      my: 0,
      k: 0, // fly-in progress 0..1 (drives fov too)
      proxy: { k: 0 },
      from: new THREE.Vector3(),
      fromLook: new THREE.Vector3(),
    };
  }

  useEffect(() => {
    const r = rig.current;
    const pos = new THREE.Vector3(...position);
    const tgt = new THREE.Vector3(...target);
    r.to = pos;
    r.toLook = tgt;
    r.from.set(pos.x * 1.5, pos.y + fromHeight, pos.z + fromDistance);
    r.fromLook.set(tgt.x, tgt.y - 6, tgt.z);
    r.fov = fov;
    r.proxy.k = reduced.current ? 1 : 0;
    r.k = r.proxy.k;
    const tween = reduced.current
      ? null
      : gsap.to(r.proxy, {
          k: 1,
          duration: 2.5,
          ease: 'power3.out',
          onUpdate: () => {
            r.k = r.proxy.k;
          },
        });
    return () => tween?.kill();
    // pose arrays are static per realm
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame((state, delta) => {
    const r = rig.current;
    if (!r.to) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const amt = reduced.current ? 0.15 : parallax;

    r.mx = THREE.MathUtils.damp(r.mx, pointer.x, 2.2, dt);
    r.my = THREE.MathUtils.damp(r.my, pointer.y, 2.2, dt);

    // fly-in blend (parallax fades in as the shot lands)
    const k = r.k;
    r.base.lerpVectors(r.from, r.to, k);
    r.look.lerpVectors(r.fromLook, r.toLook, k);

    const settle = k * k;
    const breathe = reduced.current ? 0 : 1;
    camera.position.set(
      r.base.x + (r.mx * amt + Math.sin(t * 0.21) * 0.35 * breathe) * settle,
      r.base.y + (r.my * amt * 0.5 + Math.sin(t * 0.17 + 1.3) * 0.22 * breathe) * settle,
      r.base.z + Math.cos(t * 0.13) * 0.4 * breathe * settle,
    );
    r.tmp.set(r.look.x + r.mx * amt * 0.6 * settle, r.look.y + r.my * amt * 0.3 * settle, r.look.z);
    camera.lookAt(r.tmp);

    // fov narrows as the camera settles for a subtle dolly-zoom feel
    const f = r.fov + (1 - k) * 14;
    if (Math.abs(camera.fov - f) > 0.01) {
      camera.fov = f;
      camera.updateProjectionMatrix();
    }
  });

  return null;
}
