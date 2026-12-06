import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { loft, profileExtrude } from './drive/loft';
import { smooth, useDrive } from './drive/driveState';

/* ────────────────────────── body stations: [z, yBottom, yTop, halfWidth, exponent] ────────────────────────── */
const TUB = [
  [-2.2, 0.4, 0.74, 0.66, 3.4],
  [-2.1, 0.33, 0.86, 0.78, 4.0],
  [-1.9, 0.27, 0.91, 0.85, 4.6],
  [-1.5, 0.24, 0.92, 0.89, 5.0],
  [-0.9, 0.22, 0.9, 0.9, 5.0],
  [-0.2, 0.22, 0.85, 0.89, 5.0],
  [0.6, 0.22, 0.82, 0.89, 5.0],
  [1.2, 0.24, 0.79, 0.89, 4.6],
  [1.7, 0.26, 0.7, 0.86, 4.0],
  [2.0, 0.27, 0.58, 0.77, 3.4],
  [2.2, 0.3, 0.46, 0.6, 2.8],
];
const CABIN = [
  [-1.72, 0.8, 0.86, 0.3, 2.6],
  [-1.45, 0.79, 0.93, 0.56, 2.8],
  [-1.1, 0.78, 1.06, 0.66, 2.8],
  [-0.6, 0.78, 1.19, 0.7, 2.8],
  [-0.1, 0.78, 1.27, 0.7, 2.8],
  [0.3, 0.78, 1.24, 0.71, 2.8],
  [0.65, 0.78, 1.07, 0.73, 2.8],
  [0.95, 0.78, 0.9, 0.76, 2.8],
  [1.08, 0.78, 0.82, 0.72, 2.8],
];
const WHEEL_R = 0.34;
const WHEELS = [
  { x: 0.84, z: 1.38 },
  { x: -0.84, z: 1.38 },
  { x: 0.84, z: -1.32 },
  { x: -0.84, z: -1.32 },
];

// cabin material groups: 0 = glass, 1 = body-colour pillars, 2 = roof panel
function classifyCabin(z, deg) {
  const a = deg <= 180 ? deg : 360 - deg;
  if (deg > 180) return 1; // underside (hidden)
  const alpha = a <= 90 ? a : 180 - a; // 0 at the belt line, 90 on top
  if (z < -1.3) return 1;
  if (z > 0.02) {
    if (alpha > 38 && alpha < 52) return 1; // A pillars
    return 0; // windscreen + front side glass
  }
  if (alpha > 52) return z < -0.62 && z > -1.3 ? 0 : 2; // rear glass / roof
  return 0;
}

function disc(r, w, hex) {
  void hex;
  return new THREE.CylinderGeometry(r, r, w, 28);
}

function buildWheelGeometries() {
  // tyre: lathe profile (radius, axial) revolved about Y, then laid along X
  const prof = [
    [0.215, -0.118], [0.285, -0.122], [0.328, -0.105], [0.343, -0.06], [0.346, 0],
    [0.343, 0.06], [0.328, 0.105], [0.285, 0.122], [0.215, 0.118],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const tyre = new THREE.LatheGeometry(prof, 40);
  tyre.rotateZ(-Math.PI / 2);
  // rim dish (outer face towards +X)
  const dish = new THREE.LatheGeometry(
    [[0.02, 0.1], [0.07, 0.108], [0.14, 0.098], [0.225, 0.092], [0.255, 0.085], [0.262, 0.02], [0.22, -0.02], [0.02, -0.02]].map(([r, y]) => new THREE.Vector2(r, y)),
    32,
  );
  dish.rotateZ(-Math.PI / 2);
  // spokes: five twin-spokes
  const spokes = [];
  for (let i = 0; i < 5; i++) {
    for (const off of [-0.035, 0.035]) {
      const s = new THREE.BoxGeometry(0.022, 0.2, 0.04);
      s.translate(0.098, 0.15, off);
      s.rotateX((i / 5) * Math.PI * 2);
      spokes.push(s);
    }
  }
  const spokeGeo = mergeGeometries(spokes);
  spokes.forEach((s) => s.dispose());
  const rotor = disc(0.2, 0.02);
  rotor.rotateZ(Math.PI / 2);
  rotor.translate(0.04, 0, 0);
  const blur = new THREE.CircleGeometry(0.255, 28);
  blur.rotateY(Math.PI / 2);
  blur.translate(0.108, 0, 0);
  const hub = disc(0.06, 0.03);
  hub.rotateZ(Math.PI / 2);
  hub.translate(0.108, 0, 0);
  const caliper = new THREE.BoxGeometry(0.045, 0.11, 0.13);
  caliper.translate(0.045, 0.13, 0);
  return { tyre, dish, spokeGeo, rotor, blur, hub, caliper };
}

function makeShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const x = c.getContext('2d');
  x.translate(64, 128);
  x.scale(0.5, 1);
  const g = x.createRadialGradient(0, 0, 0, 0, 0, 128);
  g.addColorStop(0, 'rgba(0,0,0,0.85)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.55)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g;
  x.fillRect(-256, -256, 512, 512);
  return new THREE.CanvasTexture(c);
}

function Wheel({ spec, parts, mats, spinRef }) {
  const left = spec.x > 0;
  return (
    <group position={[spec.x, WHEEL_R, spec.z]} rotation={[0, left ? 0 : Math.PI, 0]}>
      <group ref={(g) => (spinRef.current[`${spec.x}_${spec.z}`] = g)}>
        <mesh geometry={parts.tyre} material={mats.tyre} castShadow />
        <mesh geometry={parts.dish} material={mats.rim} />
        <mesh geometry={parts.spokeGeo} material={mats.spoke} />
        <mesh geometry={parts.hub} material={mats.hub} />
        <mesh geometry={parts.rotor} material={mats.rotor} />
        <mesh geometry={parts.blur} material={mats.blur} />
      </group>
      <mesh geometry={parts.caliper} material={mats.caliper} />
    </group>
  );
}

export default function CarModel() {
  const ds = useDrive();
  const root = useRef();
  const body = useRef();
  const cockpit = useRef();
  const headliner = useRef();
  const spins = useRef({});
  const spinAngle = useRef(0);
  const spot = useRef();
  const tailLight = useRef();
  const lastColor = useRef('');

  const built = useMemo(() => {
    const tub = loft(TUB, {
      colorFn: (x, y, z, c) => {
        // black lower skirt, dark interior tray under the cabin
        c.setRGB(1, 1, 1);
        const skirt = 1 - smooth(0.26, 0.4, y);
        c.lerp(new THREE.Color('#14161a'), skirt * 0.92);
        if (z > -1.05 && z < 0.8 && y > 0.8 && Math.abs(x) < 0.7) c.set('#17191e');
      },
    });
    const cabin = loft(CABIN, { classify: classifyCabin, samples: 56, ring: 56 });
    const mirror = new THREE.BoxGeometry(0.09, 0.055, 0.12);
    const dashG = profileExtrude([[0.3, 0.84], [0.3, 0.96], [0.52, 1.02], [0.8, 1.0], [1.0, 0.93], [1.0, 0.84]], 1.46, 0.025);
    const wheelParts = buildWheelGeometries();

    const headG = new THREE.SphereGeometry(1, 20, 12);
    const lensG = new THREE.BoxGeometry(1, 1, 1);
    const wheelRing = new THREE.RingGeometry(0.0, 0.45, 32);
    const seatBase = new THREE.BoxGeometry(0.46, 0.12, 0.5);
    const seatBack = new THREE.BoxGeometry(0.46, 0.34, 0.1);
    const wheelTorus = new THREE.TorusGeometry(0.15, 0.018, 12, 36);
    const wheelHub = new THREE.CylinderGeometry(0.045, 0.045, 0.03, 14);
    wheelHub.rotateX(Math.PI / 2);
    const spokeG = new THREE.BoxGeometry(0.17, 0.018, 0.018);
    const screenG = new THREE.PlaneGeometry(0.2, 0.09);
    const dialG = new THREE.CircleGeometry(0.052, 20);
    const shadowTex = makeShadowTexture();
    const shadowG = new THREE.PlaneGeometry(2.5, 5.2);
    shadowG.rotateX(-Math.PI / 2);

    const paint = new THREE.MeshPhysicalMaterial({
      color: '#0284c7',
      metalness: 0.12,
      roughness: 0.38,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      vertexColors: true,
      envMapIntensity: 0.7,
    });
    const paintPlain = paint.clone();
    paintPlain.vertexColors = false;
    const glass = new THREE.MeshPhysicalMaterial({ color: '#04070b', metalness: 0.5, roughness: 0.08, envMapIntensity: 0.8, clearcoat: 1, clearcoatRoughness: 0.03 });
    const trim = new THREE.MeshStandardMaterial({ color: '#15171b', roughness: 0.5, metalness: 0.3 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: '#2a2d33', roughness: 0.3, metalness: 0.9 });
    const head = new THREE.MeshStandardMaterial({ color: '#fff6e6', emissive: '#ffedcc', emissiveIntensity: 1.2, roughness: 0.2 });
    const tail = new THREE.MeshStandardMaterial({ color: '#4a0000', emissive: '#ff0000', emissiveIntensity: 1.0, roughness: 0.3 });
    const archMat = new THREE.MeshBasicMaterial({ color: '#07080a', side: THREE.DoubleSide });
    const interior = new THREE.MeshStandardMaterial({ color: '#1b1d23', roughness: 0.7 });
    const headlinerMat = new THREE.MeshStandardMaterial({ color: '#24262c', roughness: 0.9, side: THREE.BackSide });
    const hidden = new THREE.MeshBasicMaterial({ visible: false });
    const seatMat = new THREE.MeshStandardMaterial({ color: '#2a2c33', roughness: 0.6 });
    const screenMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.1, 0.8, 0.9), toneMapped: false });
    const dialMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 0.45, 0.1), toneMapped: false });
    const wheelMats = {
      tyre: new THREE.MeshStandardMaterial({ color: '#17181b', roughness: 0.88 }),
      rim: new THREE.MeshStandardMaterial({ color: '#2b2f36', metalness: 0.95, roughness: 0.28 }),
      spoke: new THREE.MeshStandardMaterial({ color: '#d5dae2', metalness: 1, roughness: 0.2, transparent: true }),
      hub: new THREE.MeshStandardMaterial({ color: '#c0392b', metalness: 0.6, roughness: 0.3 }),
      rotor: new THREE.MeshStandardMaterial({ color: '#8d939c', metalness: 0.9, roughness: 0.35 }),
      blur: new THREE.MeshBasicMaterial({ color: '#7b8088', transparent: true, opacity: 0, depthWrite: false }),
      caliper: new THREE.MeshStandardMaterial({ color: '#d63a2f', metalness: 0.4, roughness: 0.4 }),
    };
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -6,
      polygonOffsetUnits: -6,
    });

    // light positions snapped to the lofted surface so nothing floats or sinks
    const hz = tub.surfaceZ(0.56, 0.5, 1);
    const tz = tub.surfaceZ(0.42, 0.57, -1);
    const grilleZ = tub.surfaceZ(0.0, 0.36, 1);
    const archFront = tub.halfWidthAt(1.38);
    const archRear = tub.halfWidthAt(-1.32);
    return {
      tub, cabin, mirror, dashG, wheelParts, headG, lensG, wheelRing, seatBase, seatBack, wheelTorus, wheelHub, spokeG,
      screenG, dialG, shadowTex, shadowG, mats: { paint, paintPlain, glass, trim, darkMetal, head, tail, archMat, interior, headlinerMat, hidden, seatMat, screenMat, dialMat, shadowMat, ...wheelMats },
      wheelMats, hz, tz, grilleZ, archFront, archRear,
    };
  }, []);

  useEffect(
    () => () => {
      const b = built;
      [b.tub.geo, b.cabin.geo, b.mirror, b.dashG, b.headG, b.lensG, b.wheelRing, b.seatBase, b.seatBack, b.wheelTorus, b.wheelHub, b.spokeG, b.screenG, b.dialG, b.shadowG, b.shadowTex]
        .forEach((x) => x.dispose());
      Object.values(b.wheelParts).forEach((x) => x.dispose());
      Object.values(b.mats).forEach((m) => m.dispose());
    },
    [built],
  );

  const spotTarget = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, 0.2, 34);
    return o;
  }, []);
  useEffect(() => {
    if (spot.current) spot.current.target = spotTarget;
  }, [spotTarget]);

  const m = built.mats;
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    if (lastColor.current !== ds.carColor) {
      lastColor.current = ds.carColor;
      m.paint.color.set(ds.carColor);
      m.paintPlain.color.set(ds.carColor);
    }
    if (root.current) {
      root.current.position.x = ds.carX;
      root.current.rotation.y = ds.carYaw;
    }
    if (body.current) {
      body.current.position.y = ds.bob;
      body.current.rotation.x = ds.carPitch;
      body.current.rotation.z = ds.carRoll;
    }
    const isCock = ds.cam === 'cockpit';
    if (cockpit.current) cockpit.current.visible = isCock;
    if (headliner.current) headliner.current.visible = isCock;

    // wheel roll (true rolling speed), with a blur disc fading in so fast spin doesn't strobe
    const omega = ds.speed / WHEEL_R;
    spinAngle.current = (spinAngle.current + omega * dt) % (Math.PI * 2);
    const blur = smooth(14, 34, omega);
    m.blur.opacity = blur * 0.5;
    m.spoke.opacity = 1 - blur * 0.55;
    for (const k in spins.current) {
      const g = spins.current[k];
      if (g) g.rotation.x = k.startsWith('-') ? -spinAngle.current : spinAngle.current;
    }

    // lights
    const L = ds.lights;
    m.head.emissiveIntensity = 1.1 + L * 5.5;
    m.tail.emissiveIntensity = 1.0 + L * 1.4;
    if (spot.current) spot.current.intensity = L * 520;
    if (tailLight.current) tailLight.current.intensity = L * 5;
    void t;
  });

  const { tub, cabin } = built;
  const archX = (side, hw) => side * (hw + 0.004);

  return (
    <group ref={root}>
      {/* soft contact shadow */}
      <mesh geometry={built.shadowG} material={m.shadowMat} position={[0, 0.012, 0.05]} renderOrder={2} />

      {/* wheels stay planted on the road */}
      {WHEELS.map((w) => (
        <Wheel key={`${w.x}_${w.z}`} spec={w} parts={built.wheelParts} mats={built.wheelMats} spinRef={spins} />
      ))}

      {/* sprung body */}
      <group ref={body}>
        <mesh geometry={tub.geo} material={m.paint} castShadow />
        <mesh geometry={cabin.geo} material={[m.glass, m.paintPlain, m.paintPlain]} castShadow />
        <mesh ref={headliner} geometry={cabin.geo} material={[m.hidden, m.hidden, m.headlinerMat]} visible={false} />

        {/* black wheel-arch discs behind the tyres */}
        {[
          [1, 1.38, built.archFront],
          [-1, 1.38, built.archFront],
          [1, -1.32, built.archRear],
          [-1, -1.32, built.archRear],
        ].map(([s, z, hw]) => (
          <mesh key={`${s}${z}`} material={m.archMat} position={[archX(s, hw), WHEEL_R, z]} rotation={[0, (s * Math.PI) / 2, 0]}>
            <circleGeometry args={[0.43, 32]} />
          </mesh>
        ))}

        {/* ducktail lip, mirrors */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.84, 0.97, 0.62]}>
            <mesh geometry={built.mirror} material={m.paintPlain} position={[s * 0.07, 0, 0]} rotation={[0, s * 0.25, 0]} />
            <mesh position={[s * -0.02, -0.04, -0.01]} rotation={[0, 0, s * 0.5]} material={m.trim}>
              <boxGeometry args={[0.1, 0.025, 0.03]} />
            </mesh>
          </group>
        ))}

        {/* headlights + DRL */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.56, 0.5, built.hz - 0.03]} rotation={[0, s * 0.42, 0]}>
            <mesh geometry={built.headG} material={m.head} scale={[0.17, 0.045, 0.06]} />
            <mesh geometry={built.lensG} material={m.head} position={[0, -0.075, 0.01]} scale={[0.22, 0.012, 0.03]} />
          </group>
        ))}
        {/* grille / splitter */}
        <mesh position={[0, 0.34, built.grilleZ - 0.02]} material={m.trim}>
          <boxGeometry args={[0.66, 0.1, 0.06]} />
        </mesh>
        <mesh position={[0, 0.27, built.grilleZ - 0.06]} material={m.trim}>
          <boxGeometry args={[1.5, 0.025, 0.2]} />
        </mesh>

        {/* tail-light bar + clusters */}
        <mesh geometry={built.lensG} material={m.tail} position={[0, 0.565, built.tz - 0.012]} scale={[1.0, 0.022, 0.02]} />
        {[-1, 1].map((s) => (
          <mesh key={s} geometry={built.lensG} material={m.tail} position={[s * 0.42, 0.55, built.tz - 0.01]} rotation={[0, -s * 0.18, 0]} scale={[0.28, 0.07, 0.025]} />
        ))}
        {/* diffuser + exhaust */}
        <mesh position={[0, 0.3, -2.1]} material={m.trim}>
          <boxGeometry args={[1.1, 0.1, 0.12]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.36, 0.28, -2.2]} rotation={[Math.PI / 2, 0, 0]} material={m.darkMetal}>
            <cylinderGeometry args={[0.05, 0.05, 0.14, 16]} />
          </mesh>
        ))}

        {/* headlight beam + red wash behind the car (strength follows ds.lights) */}
        <spotLight ref={spot} position={[0, 0.62, 2.1]} angle={0.5} penumbra={0.9} distance={70} decay={2} intensity={0} color="#fff0d6" />
        <primitive object={spotTarget} />
        <pointLight ref={tailLight} position={[0, 0.5, -2.8]} color="#ff2a1a" intensity={0} distance={9} decay={2} />

        {/* cockpit: dashboard, wheel, seats */}
        <group ref={cockpit} visible={false}>
          <mesh geometry={built.dashG} material={m.interior} />
          {/* instrument hood + screens */}
          <mesh position={[0.4, 1.04, 0.5]} material={m.interior}>
            <boxGeometry args={[0.36, 0.08, 0.2]} />
          </mesh>
          <mesh geometry={built.dialG} material={m.dialMat} position={[0.33, 1.07, 0.42]} rotation={[-0.5, Math.PI, 0]} />
          <mesh geometry={built.dialG} material={m.dialMat} position={[0.47, 1.07, 0.42]} rotation={[-0.5, Math.PI, 0]} />
          <mesh geometry={built.screenG} material={m.screenMat} position={[0, 0.99, 0.46]} rotation={[0.55, Math.PI, 0]} />
          {/* steering wheel (left-hand drive: driver sits on the sea side) */}
          <group position={[0.4, 1.0, 0.3]} rotation={[-0.4, Math.PI, 0]}>
            <mesh geometry={built.wheelTorus} material={m.trim} />
            <mesh geometry={built.wheelHub} material={m.trim} />
            <mesh geometry={built.spokeG} material={m.trim} position={[0.085, 0, 0]} />
            <mesh geometry={built.spokeG} material={m.trim} position={[-0.085, 0, 0]} />
            <mesh geometry={built.spokeG} material={m.trim} position={[0, -0.085, 0]} rotation={[0, 0, Math.PI / 2]} />
          </group>
          {[0.4, -0.4].map((x) => (
            <group key={x} position={[x, 0.88, -0.62]}>
              <mesh geometry={built.seatBase} material={m.seatMat} />
              <mesh geometry={built.seatBack} material={m.seatMat} position={[0, 0.22, -0.22]} rotation={[-0.25, 0, 0]} />
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}
