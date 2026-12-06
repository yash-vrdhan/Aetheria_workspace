import React, { useState, useRef, useEffect, useCallback, useMemo, Component, memo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import SceneShell from '../3d/SceneShell';
import CarModel from '../3d/CarModel';
import CoastalEnvironment from '../3d/CoastalEnvironment';
import WeatherSystem from '../3d/WeatherSystem';
import DriveAtmosphere from '../3d/drive/Sky';
import { DriveCtx, PERIOD, createDriveState, smooth, useDrive } from '../3d/drive/driveState';
import { useSceneFx } from '../3d/sceneContext';
import { soundSynth } from '../audio/SoundSynth';
import {
  Camera, Sun, CloudRain, CloudLightning, Snowflake, CloudFog, Moon, Sunset, Gauge, Video, Volume2,
  VolumeX, Palette, Eye, AlertCircle, RefreshCw,
} from 'lucide-react';

/* ═══════════════════════════════════════════════════════════════
   Camera presets. The car faces +Z at the origin; the sea is on the +X side.
   `attach` presets ride with the car's lane drift and suspension.
   ═══════════════════════════════════════════════════════════════ */
const CAMERAS = {
  chase:     { label: 'Chase Cam',       pos: [0, 2.15, -8.6],     look: [0, 1.15, 12],     fov: 50 },
  cockpit:   { label: 'Cockpit / POV',   pos: [0.4, 1.13, -0.24],  look: [0.4, 1.0, 30],    fov: 72, attach: true },
  cinematic: { label: 'Cinematic Low',   pos: [3.7, 0.95, -5.2],   look: [0, 0.75, 4],      fov: 40 },
  bumper:    { label: 'Bumper Cam',      pos: [0, 0.5, 2.6],       look: [0, 0.55, 40],     fov: 68, attach: true },
  coastal:   { label: 'Coastal Drone',   pos: [-5.0, 5.4, -8.0],   look: [3.5, 0.6, 5],     fov: 50 },
  topDown:   { label: 'Aerial Birdseye', pos: [0, 16.0, 2.0],      look: [0, 0, 8.0],       fov: 50 },
};
const CAM_KEYS = Object.keys(CAMERAS);

const CAR_COLORS = [
  { id: 'blue',  color: '#0284c7', name: 'Pacific Blue' },
  { id: 'red',   color: '#e11d48', name: 'Sunset Ruby' },
  { id: 'green', color: '#10b981', name: 'Emerald Bay' },
  { id: 'dark',  color: '#1e293b', name: 'Obsidian' },
  { id: 'white', color: '#f8fafc', name: 'Pearl White' },
];

const SPEED_PRESETS = [
  { label: 'Chill',  speed: 45 },
  { label: 'Cruise', speed: 75 },
  { label: 'Sport',  speed: 115 },
];

const WEATHER_INFO = {
  clear: { label: 'Clear', Icon: Sun, color: '#fbbf24' },
  rain:  { label: 'Rain', Icon: CloudRain, color: '#60a5fa' },
  storm: { label: 'Thunderstorm', Icon: CloudLightning, color: '#a78bfa' },
  snow:  { label: 'Snowfall', Icon: Snowflake, color: '#bae6fd' },
  mist:  { label: 'Mist', Icon: CloudFog, color: '#cbd5e1' },
};

const BLOOM = { strength: 0.38, radius: 0.55, threshold: 1.0 };

/* ─────────────────────────────────────────────────────────────
   Drive clock: advances distance, eases speed / time of day / wet road,
   and animates the car's lane drift + suspension. Mutates `ds` only.
   ───────────────────────────────────────────────────────────── */
function DriveClock() {
  const ds = useDrive();
  const fx = useSceneFx();
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const prev = ds.speed;
    ds.speed += (ds.speedTarget / 3.6 - ds.speed) * (1 - Math.exp(-dt * 1.1));
    ds.accel = dt > 0 ? (ds.speed - prev) / dt : 0;
    ds.dist += ds.speed * dt;
    ds.scroll = ds.dist % PERIOD;

    ds.night += (ds.nightTarget - ds.night) * (1 - Math.exp(-dt * 0.8));
    if (Math.abs(ds.nightTarget - ds.night) < 0.001) ds.night = ds.nightTarget;

    const wetT = Math.min(1, fx.rain * 1.3);
    ds.wet += (wetT - ds.wet) * (1 - Math.exp(-dt * (wetT > ds.wet ? 0.6 : 0.05)));
    const gloom = fx.dark + fx.mist * 0.6 + fx.snow * 0.3;
    ds.lamps = Math.max(smooth(0.3, 0.75, ds.night), smooth(0.45, 0.8, gloom));
    ds.lights = Math.max(smooth(0.2, 0.6, ds.night), smooth(0.2, 0.5, gloom));

    // gentle lane drift, camber roll, pitch from speed changes, a little road vibration
    const k = fx.reduced ? 0.3 : 1;
    ds.carX = (Math.sin(t * 0.11) * 0.14 + Math.sin(t * 0.29 + 1) * 0.04) * k;
    const vx = (Math.cos(t * 0.11) * 0.11 * 0.14 + Math.cos(t * 0.29 + 1) * 0.29 * 0.04) * k;
    ds.carYaw = Math.atan2(vx, Math.max(ds.speed, 3)) * 3;
    ds.carRoll = -vx * 0.18 + Math.sin(t * 0.5) * 0.0025 * k;
    ds.carPitch = -ds.accel * 0.006 + Math.sin(t * 0.7) * 0.0015 * k;
    const buzz = (Math.sin(t * 17) + Math.sin(t * 26.3)) * 0.5 * 0.0022 * Math.min(1, ds.speed / 20) * k;
    ds.bob = Math.sin(t * 1.3) * 0.004 * k + buzz;
  });
  return null;
}

/* ─────────────────────────────────────────────────────────────
   Camera rig: damped transitions between presets, speed-dependent FOV and shake.
   ───────────────────────────────────────────────────────────── */
function DriveCamera() {
  const ds = useDrive();
  const fx = useSceneFx();
  const rig = useRef(null);
  if (!rig.current) {
    rig.current = {
      pos: new THREE.Vector3(...CAMERAS.coastal.pos), // start with a short fly-in from the drone view
      look: new THREE.Vector3(...CAMERAS.coastal.look),
      tPos: new THREE.Vector3(),
      tLook: new THREE.Vector3(),
      fov: CAMERAS.coastal.fov,
    };
  }
  useFrame((state, delta) => {
    const r = rig.current;
    const camera = state.camera;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const cam = CAMERAS[ds.cam] || CAMERAS.chase;
    r.tPos.set(...cam.pos);
    r.tLook.set(...cam.look);
    if (cam.attach) {
      r.tPos.x += ds.carX;
      r.tPos.y += ds.bob * 1.5;
      r.tLook.x += ds.carX;
    }
    const kPos = 1 - Math.exp(-dt * 2.6);
    r.pos.lerp(r.tPos, kPos);
    r.look.lerp(r.tLook, 1 - Math.exp(-dt * 3.4));

    const kmh = ds.speed * 3.6;
    const fast = smooth(70, 125, kmh);
    const shake = fx.reduced ? 0 : fast * 0.011 + (ds.cam === 'cockpit' || ds.cam === 'bumper' ? 0.0025 : 0);
    camera.position.set(
      r.pos.x + (Math.sin(t * 21.7) + Math.sin(t * 13.1)) * 0.5 * shake,
      r.pos.y + (Math.sin(t * 27.3) + Math.sin(t * 17.9 + 1)) * 0.5 * shake,
      r.pos.z,
    );
    camera.lookAt(r.look);

    const targetFov = cam.fov + fast * 5 + smooth(0, 125, kmh) * 1.5;
    r.fov += (targetFov - r.fov) * (1 - Math.exp(-dt * 2.2));
    if (Math.abs(camera.fov - r.fov) > 0.01) {
      camera.fov = r.fov;
      camera.updateProjectionMatrix();
    }
  });
  return null;
}

const DriveWorld = memo(function DriveWorld({ ds, weather }) {
  return (
    <DriveCtx.Provider value={ds}>
      <DriveClock />
      <DriveCamera />
      <DriveAtmosphere />
      <CoastalEnvironment />
      <CarModel />
      <WeatherSystem weather={weather} />
    </DriveCtx.Provider>
  );
});

/* ─────────────────────────────────────────────────────────────
   Scene Error Boundary — prevents black screens on rendering failures
   ───────────────────────────────────────────────────────────── */
class SceneErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error('Drive3DScene caught rendering error:', error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(180deg, #090d16 0%, #0f172a 100%)',
          color: '#f8fafc',
          zIndex: 10,
          padding: '20px',
          textAlign: 'center',
        }}>
          <AlertCircle size={44} style={{ color: '#ef4444', marginBottom: '14px' }} />
          <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: 600 }}>3D Navigation View</h3>
          <p style={{ color: '#94a3b8', fontSize: '13px', maxWidth: '440px', margin: '0 0 18px 0', lineHeight: 1.5 }}>
            {this.state.error?.message || 'WebGL encountered an unexpected graphics state.'}
          </p>
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '9px 18px',
              borderRadius: '12px',
              background: '#0284c7',
              border: 'none',
              color: '#ffffff',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '13px',
              boxShadow: '0 4px 14px rgba(2,132,199,0.4)',
            }}
          >
            <RefreshCw size={14} />
            Reload 3D Highway
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

/* ═══════════════════════════════════════════════════════════════
   MAIN 3D COASTAL ROAD NAVIGATION VIEW
   ═══════════════════════════════════════════════════════════════ */
function Drive3DSceneContent({ weather }) {
  const ds = useMemo(() => createDriveState(), []);
  const [camMode, setCamMode] = useState('chase');
  const [speedIndex, setSpeedIndex] = useState(1); // default 'Cruise' 75 km/h
  const [carColor, setCarColor] = useState('#0284c7');
  const [isNight, setIsNight] = useState(false);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [isHudHidden, setIsHudHidden] = useState(false);

  const speedKmh = SPEED_PRESETS[speedIndex].speed;
  const weatherInfo = WEATHER_INFO[weather] || WEATHER_INFO.clear;
  const WeatherIcon = weatherInfo.Icon;

  // mirror React state into the mutable drive state the 3D tree reads
  useEffect(() => { ds.cam = camMode; }, [ds, camMode]);
  useEffect(() => { ds.speedTarget = speedKmh; }, [ds, speedKmh]);
  useEffect(() => { ds.carColor = carColor; }, [ds, carColor]);
  useEffect(() => { ds.nightTarget = isNight ? 1 : 0; }, [ds, isNight]);

  const cycleCamera = useCallback(() => {
    setCamMode((prev) => CAM_KEYS[(CAM_KEYS.indexOf(prev) + 1) % CAM_KEYS.length]);
  }, []);
  const cycleSpeed = useCallback(() => {
    setSpeedIndex((prev) => (prev + 1) % SPEED_PRESETS.length);
  }, []);
  const toggleNight = useCallback(() => setIsNight((p) => !p), []);

  // Ambience per weather: surf on clear days, rain / thunder / wind in storms, hush in snow and mist.
  const applyAudio = useCallback((on, w) => {
    const v = { rain: 0, wind: 0, stream: 0, thunder: 0 };
    if (on) {
      if (w === 'rain') Object.assign(v, { rain: 0.5, wind: 0.3 });
      else if (w === 'storm') Object.assign(v, { rain: 0.55, wind: 0.4, thunder: 0.25 });
      else if (w === 'snow') Object.assign(v, { wind: 0.3 });
      else if (w === 'mist') Object.assign(v, { wind: 0.22, stream: 0.3 });
      else Object.assign(v, { wind: 0.3, stream: 0.4 });
    }
    Object.entries(v).forEach(([ch, vol]) => soundSynth.setChannelVolume(ch, vol));
  }, []);

  const toggleAudio = useCallback(() => {
    soundSynth.resume();
    setIsAudioPlaying((prev) => !prev);
  }, []);

  useEffect(() => {
    applyAudio(isAudioPlaying, weather);
  }, [isAudioPlaying, weather, applyAudio]);

  useEffect(() => () => applyAudio(false, 'clear'), [applyAudio]);

  // Keyboard Shortcuts: C = Camera, S = Speed, M = Audio, T = Time of day
  useEffect(() => {
    const handleKey = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName) || e.metaKey || e.ctrlKey) return;
      const k = e.key.toLowerCase();
      if (k === 'c') cycleCamera();
      if (k === 's') cycleSpeed();
      if (k === 'm') toggleAudio();
      if (k === 't') toggleNight();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [cycleCamera, cycleSpeed, toggleAudio, toggleNight]);

  const world = useMemo(() => <DriveWorld ds={ds} weather={weather} />, [ds, weather]);

  return (
    <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 0 }}>
      <SceneShell bloom={BLOOM} exposure={1.05} background="#f0b383">
        {world}
      </SceneShell>

      {/* ══════════════════════════════════════════════════════
           HUD OVERLAY — Modern Glassmorphism Navigation Bar
         ══════════════════════════════════════════════════════ */}
      {!isHudHidden && (
        <div style={{
          position: 'absolute',
          bottom: '22px',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '7px 10px',
          background: 'rgba(10, 15, 28, 0.65)',
          backdropFilter: 'blur(20px) saturate(1.5)',
          WebkitBackdropFilter: 'blur(20px) saturate(1.5)',
          border: '1px solid rgba(255, 255, 255, 0.15)',
          borderRadius: '18px',
          zIndex: 10,
          pointerEvents: 'auto',
          boxShadow: '0 12px 40px rgba(0,0,0,0.4)',
        }}>
          {/* Speed Preset Button */}
          <button
            onClick={cycleSpeed}
            title="Click or press 'S' to adjust speed"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '11px',
              background: 'rgba(56, 189, 248, 0.12)',
              border: '1px solid rgba(56, 189, 248, 0.3)',
              color: '#f0f9ff',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
          >
            <Gauge size={14} style={{ color: '#38bdf8' }} />
            <span style={{ fontFamily: 'monospace', fontSize: '14px', fontWeight: 800, color: '#38bdf8', letterSpacing: '0.5px' }}>
              {speedKmh}
            </span>
            <span style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 600 }}>km/h</span>
            <span style={{ fontSize: '9px', background: 'rgba(255,255,255,0.1)', padding: '1px 5px', borderRadius: '4px', color: '#cbd5e1' }}>
              {SPEED_PRESETS[speedIndex].label}
            </span>
          </button>

          {/* Divider */}
          <div style={{ width: '1px', height: '22px', background: 'rgba(255,255,255,0.14)' }} />

          {/* Camera Preset Button */}
          <button
            onClick={cycleCamera}
            title="Click or press 'C' to switch camera view"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '11px',
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: '#f0f9ff',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
          >
            <Camera size={14} style={{ color: '#a78bfa' }} />
            <span>{CAMERAS[camMode].label}</span>
          </button>

          {/* Divider */}
          <div style={{ width: '1px', height: '22px', background: 'rgba(255,255,255,0.14)' }} />

          {/* Car Color Picker Toggle */}
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setShowColorPicker(prev => !prev)}
              title="Change Car Paint"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 10px',
                borderRadius: '11px',
                background: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.1)',
                color: '#f0f9ff',
                fontSize: '12px',
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: carColor, border: '1px solid #ffffff' }} />
              <Palette size={13} style={{ color: '#94a3b8' }} />
            </button>

            {/* Popover Color Palette */}
            {showColorPicker && (
              <div style={{
                position: 'absolute',
                bottom: '42px',
                left: '50%',
                transform: 'translateX(-50%)',
                display: 'flex',
                gap: '8px',
                padding: '8px 12px',
                background: 'rgba(15, 23, 42, 0.95)',
                backdropFilter: 'blur(16px)',
                border: '1px solid rgba(255,255,255,0.15)',
                borderRadius: '14px',
                boxShadow: '0 8px 30px rgba(0,0,0,0.5)',
              }}>
                {CAR_COLORS.map(c => (
                  <button
                    key={c.id}
                    onClick={() => {
                      setCarColor(c.color);
                      setShowColorPicker(false);
                    }}
                    title={c.name}
                    style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      background: c.color,
                      border: carColor === c.color ? '2px solid #ffffff' : '1px solid rgba(255,255,255,0.2)',
                      cursor: 'pointer',
                      transform: carColor === c.color ? 'scale(1.2)' : 'none',
                      transition: 'transform 0.15s ease',
                    }}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Divider */}
          <div style={{ width: '1px', height: '22px', background: 'rgba(255,255,255,0.14)' }} />

          {/* Audio Highway Hum & Waves Toggle */}
          <button
            onClick={toggleAudio}
            title="Click or press 'M' to toggle highway driving & surf audio"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 11px',
              borderRadius: '11px',
              background: isAudioPlaying ? 'rgba(52, 211, 153, 0.18)' : 'rgba(255,255,255,0.08)',
              border: isAudioPlaying ? '1px solid rgba(52, 211, 153, 0.4)' : '1px solid rgba(255,255,255,0.1)',
              color: isAudioPlaying ? '#34d399' : '#94a3b8',
              fontSize: '12px',
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            {isAudioPlaying ? <Volume2 size={14} /> : <VolumeX size={14} />}
            <span>{isAudioPlaying ? 'Audio On' : 'Audio Off'}</span>
          </button>

          {/* Divider */}
          <div style={{ width: '1px', height: '22px', background: 'rgba(255,255,255,0.14)' }} />

          {/* Time of day */}
          <button
            onClick={toggleNight}
            title="Click or press 'T' to switch between golden hour and night"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 11px',
              borderRadius: '11px',
              background: isNight ? 'rgba(129, 140, 248, 0.18)' : 'rgba(251, 191, 36, 0.14)',
              border: isNight ? '1px solid rgba(129, 140, 248, 0.4)' : '1px solid rgba(251, 191, 36, 0.35)',
              color: isNight ? '#a5b4fc' : '#fcd34d',
              fontSize: '12px',
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            {isNight ? <Moon size={14} /> : <Sunset size={14} />}
            <span>{isNight ? 'Night' : 'Golden Hour'}</span>
          </button>

          {/* Divider */}
          <div style={{ width: '1px', height: '22px', background: 'rgba(255,255,255,0.14)' }} />

          {/* Weather Indicator */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 10px',
            borderRadius: '11px',
            color: '#e2e8f0',
            fontSize: '12px',
            fontWeight: 500,
          }}>
            <WeatherIcon size={14} style={{ color: weatherInfo.color }} />
            <span>{weatherInfo.label}</span>
          </div>

          {/* Minimize HUD button */}
          <button
            onClick={() => setIsHudHidden(true)}
            title="Hide HUD (Press H or click to view clean scenery)"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#64748b',
              cursor: 'pointer',
              padding: '4px',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <Eye size={13} />
          </button>
        </div>
      )}

      {/* Unhide HUD button if hidden */}
      {isHudHidden && (
        <button
          onClick={() => setIsHudHidden(false)}
          title="Show Navigation HUD"
          style={{
            position: 'absolute',
            bottom: '20px',
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 14px',
            background: 'rgba(10, 15, 28, 0.6)',
            backdropFilter: 'blur(16px)',
            border: '1px solid rgba(255,255,255,0.15)',
            borderRadius: '12px',
            color: '#cbd5e1',
            fontSize: '11px',
            fontWeight: 600,
            cursor: 'pointer',
            zIndex: 10,
            pointerEvents: 'auto',
          }}
        >
          <Eye size={12} />
          <span>Show Drive HUD</span>
        </button>
      )}

      {/* Top Right Live Highway Broadcast Badge */}
      <div style={{
        position: 'absolute',
        top: '64px', // clear of App's fixed top-right "Exit Zen Mode" pill
        right: '18px',
        display: 'flex',
        alignItems: 'center',
        gap: '7px',
        padding: '6px 12px',
        background: 'rgba(10, 15, 28, 0.55)',
        backdropFilter: 'blur(14px)',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: '10px',
        zIndex: 10,
      }}>
        <div style={{
          width: '7px',
          height: '7px',
          borderRadius: '50%',
          background: '#ef4444',
          boxShadow: '0 0 8px #ef4444',
          animation: 'pulse-dot 2s ease-in-out infinite',
        }} />
        <Video size={13} style={{ color: '#94a3b8' }} />
        <span style={{ fontSize: '11px', color: '#f1f5f9', fontWeight: 600, letterSpacing: '0.6px' }}>
          CA-1 PACIFIC COAST LIVE
        </span>
      </div>

      <style>{`
        @keyframes pulse-dot {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.25; }
        }
      `}</style>
    </div>
  );
}

export default function Drive3DScene({ weather = 'clear', ...props }) {
  return (
    <SceneErrorBoundary>
      <Drive3DSceneContent {...props} weather={weather} />
    </SceneErrorBoundary>
  );
}
