import { useEffect, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";

export const RECORD_FRAGMENTS = [
  "Previous diagnoses",
  "Medication history",
  "Laboratory results",
  "Hospital visits",
  "Medical procedures",
  "Physician notes",
];

type Props = {
  progressRef: MutableRefObject<number>;
  activeStage: 0 | 1 | 2;
  reducedMotion: boolean;
};

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function GoalVision3D({ progressRef, activeStage, reducedMotion }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    const mountEl: HTMLDivElement = container;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      setFallback(true);
      return;
    }

    const width = mountEl.clientWidth || 520;
    const height = mountEl.clientHeight || 520;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    mountEl.innerHTML = "";
    mountEl.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(0, 0.15, 9.6);

    // Clinical futuristic lighting
    const ambient = new THREE.AmbientLight(0xdbeafe, 1.15);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(5, 7, 7);
    scene.add(keyLight);

    const cyanLight = new THREE.PointLight(0x38bdf8, 3.6, 26);
    cyanLight.position.set(-4, 2, 4);
    scene.add(cyanLight);

    const deepLight = new THREE.PointLight(0x0284c7, 3.0, 24);
    deepLight.position.set(4, -3, -2);
    scene.add(deepLight);

    const world = new THREE.Group();
    scene.add(world);

    // Central Patient Core
    const coreGroup = new THREE.Group();
    world.add(coreGroup);

    const coreSphereGeo = new THREE.SphereGeometry(0.68, 32, 32);
    const coreSphereMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.42,
      roughness: 0.12,
      metalness: 0.08,
      clearcoat: 1.0,
    });
    const coreSphere = new THREE.Mesh(coreSphereGeo, coreSphereMat);
    coreGroup.add(coreSphere);

    const coreShellGeo = new THREE.IcosahedronGeometry(0.98, 1);
    const coreShellMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      wireframe: true,
      transparent: true,
      opacity: 0.42,
    });
    const coreShell = new THREE.Mesh(coreShellGeo, coreShellMat);
    coreGroup.add(coreShell);

    const haloGeo = new THREE.TorusGeometry(1.26, 0.018, 16, 84);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.45,
    });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.rotation.x = Math.PI / 2.6;
    coreGroup.add(halo);

    // Vertical longitudinal timeline spine (reveals during Stage 1 -> Stage 2)
    const spineGeo = new THREE.CylinderGeometry(0.032, 0.032, 4.6, 16);
    const spineMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
    });
    const spine = new THREE.Mesh(spineGeo, spineMat);
    world.add(spine);

    // 6 Record Pods + Links + Traveling Data Pulses
    const podGeo = new THREE.OctahedronGeometry(0.28, 1);
    const podGlowGeo = new THREE.SphereGeometry(0.14, 16, 16);
    const pulseGeo = new THREE.SphereGeometry(0.075, 12, 12);

    const scatteredTargets = [
      new THREE.Vector3(-3.15, 2.15, -0.7),
      new THREE.Vector3(3.25, 1.85, 0.6),
      new THREE.Vector3(-3.45, -0.35, 1.1),
      new THREE.Vector3(3.35, -0.55, -1.0),
      new THREE.Vector3(-2.65, -2.25, -0.5),
      new THREE.Vector3(2.85, -2.15, 0.8),
    ];

    const timelineTargets = RECORD_FRAGMENTS.map((_, i) => {
      const y = 1.9 - i * 0.76;
      const angle = i * 1.15;
      return new THREE.Vector3(Math.cos(angle) * 0.95, y, Math.sin(angle) * 0.95);
    });

    const networkTargets = [
      new THREE.Vector3(-2.1, 1.65, 0.5),
      new THREE.Vector3(2.15, 1.55, -0.4),
      new THREE.Vector3(-2.45, -0.2, -0.8),
      new THREE.Vector3(2.45, 0.15, 0.75),
      new THREE.Vector3(-1.6, -1.75, 0.65),
      new THREE.Vector3(1.85, -1.65, -0.55),
    ];

    type PodItem = {
      group: THREE.Group;
      mesh: THREE.Mesh;
      mat: THREE.MeshPhysicalMaterial;
      line: THREE.Line;
      lineMat: THREE.LineBasicMaterial;
      pulse: THREE.Mesh;
      pulseMat: THREE.MeshBasicMaterial;
      phase: number;
    };

    const pods: PodItem[] = [];

    for (let i = 0; i < 6; i++) {
      const group = new THREE.Group();
      const mat = new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        emissive: 0x0284c7,
        emissiveIntensity: 0.35,
        roughness: 0.18,
        metalness: 0.15,
        clearcoat: 0.9,
      });
      const mesh = new THREE.Mesh(podGeo, mat);
      const glow = new THREE.Mesh(
        podGlowGeo,
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      group.add(mesh, glow);
      group.position.copy(scatteredTargets[i]);
      world.add(group);

      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        scatteredTargets[i].clone(),
      ]);
      const lineMat = new THREE.LineBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.12,
      });
      const line = new THREE.Line(lineGeo, lineMat);
      world.add(line);

      const pulseMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
      });
      const pulse = new THREE.Mesh(pulseGeo, pulseMat);
      world.add(pulse);

      pods.push({ group, mesh, mat, line, lineMat, pulse, pulseMat, phase: i * 1.05 });
    }

    // Outer Vision Network Constellation (fades in during Stage 2)
    const visionGroup = new THREE.Group();
    world.add(visionGroup);
    const outerNodes: THREE.Vector3[] = [
      new THREE.Vector3(0, 2.75, 0.4),
      new THREE.Vector3(-3.2, 0.85, -0.4),
      new THREE.Vector3(3.2, 0.8, 0.35),
      new THREE.Vector3(-2.6, -1.9, 0.25),
      new THREE.Vector3(2.65, -1.85, -0.35),
      new THREE.Vector3(0, -2.75, -0.2),
    ];
    const outerNodeGeo = new THREE.SphereGeometry(0.16, 16, 16);
    const outerNodeMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0,
    });
    const outerLinkMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
    });

    outerNodes.forEach((pos, idx) => {
      const m = new THREE.Mesh(outerNodeGeo, outerNodeMat);
      m.position.copy(pos);
      visionGroup.add(m);

      // Connect outer node to nearest network target and adjacent outer node
      const next = outerNodes[(idx + 1) % outerNodes.length];
      const lg = new THREE.BufferGeometry().setFromPoints([pos, next]);
      visionGroup.add(new THREE.Line(lg, outerLinkMat));

      const linkToPod = new THREE.BufferGeometry().setFromPoints([pos, networkTargets[idx]]);
      visionGroup.add(new THREE.Line(linkToPod, outerLinkMat));
    });

    // Ambient sea-blue particle field
    const particleCount = 120;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 12;
      pPositions[i * 3 + 1] = (Math.random() - 0.5) * 8.5;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 6.5;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(pPositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x7dd3fc,
      size: 0.055,
      transparent: true,
      opacity: 0.55,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(mountEl);

    const clock = new THREE.Clock();
    let frameId = 0;
    const tempPos = new THREE.Vector3();
    const targetCorePos = new THREE.Vector3();

    function animate() {
      frameId = requestAnimationFrame(animate);
      const t = reducedMotion ? 0.5 : clock.getElapsedTime();
      const p = clamp01(progressRef.current);

      // Stage blending weights
      const toTimeline = smoothstep(0.22, 0.54, p);
      const toVision = smoothstep(0.66, 0.94, p);

      // Camera subtle zoom & angle shift with scroll
      camera.position.z = 9.6 - toTimeline * 0.7 + toVision * 0.9;
      camera.position.y = 0.15 + Math.sin(p * Math.PI) * 0.25;
      camera.lookAt(0, 0, 0);

      // Rotate entire world slowly
      world.rotation.y = reducedMotion ? p * 0.6 : t * 0.14 + p * 1.15;
      coreGroup.rotation.y = reducedMotion ? 0.2 : -t * 0.35;
      coreShell.rotation.x = reducedMotion ? 0.2 : t * 0.25;

      const corePulse = 1 + (reducedMotion ? 0 : Math.sin(t * 2.1) * 0.045);
      coreSphere.scale.setScalar(corePulse);

      // Timeline spine visibility
      spineMat.opacity = toTimeline * (1 - toVision * 0.65) * 0.72;
      spine.scale.y = 0.3 + toTimeline * 0.7;

      // Update each of the 6 clinical record pods
      pods.forEach((pod, idx) => {
        const driftX = reducedMotion ? 0 : Math.sin(t * 0.75 + pod.phase) * 0.16 * (1 - toTimeline * 0.7);
        const driftY = reducedMotion ? 0 : Math.cos(t * 0.85 + pod.phase) * 0.16 * (1 - toTimeline * 0.7);

        const p0 = scatteredTargets[idx];
        const p1 = timelineTargets[idx];
        const p2 = networkTargets[idx];

        tempPos.copy(p0).lerp(p1, toTimeline).lerp(p2, toVision);
        tempPos.x += driftX;
        tempPos.y += driftY;

        pod.group.position.copy(tempPos);
        pod.mesh.rotation.y = reducedMotion ? idx * 0.5 : t * 0.8 + pod.phase;
        pod.mesh.rotation.x = reducedMotion ? idx * 0.3 : t * 0.5;

        // Pod emissive shifts from muted/isolated to luminous sea-cyan when connected
        pod.mat.emissiveIntensity = 0.22 + toTimeline * 0.45;

        // Spine anchor in timeline mode vs center in fragmented/vision modes
        targetCorePos.set(0, p1.y * toTimeline * (1 - toVision), 0);
        const posAttr = pod.line.geometry.getAttribute("position") as THREE.BufferAttribute;
        posAttr.setXYZ(0, targetCorePos.x, targetCorePos.y, targetCorePos.z);
        posAttr.setXYZ(1, tempPos.x, tempPos.y, tempPos.z);
        posAttr.needsUpdate = true;

        pod.lineMat.opacity = 0.12 + toTimeline * 0.68;

        // Animated data pulse along connection when unified
        const flow = (t * 0.55 + idx * 0.17) % 1;
        pod.pulse.position.lerpVectors(tempPos, targetCorePos, flow);
        pod.pulseMat.opacity = toTimeline * 0.88;
      });

      // Outer vision constellation fade-in
      outerNodeMat.opacity = toVision * 0.88;
      outerLinkMat.opacity = toVision * 0.52;
      visionGroup.rotation.z = reducedMotion ? 0 : Math.sin(t * 0.2) * 0.08;

      particles.rotation.y = reducedMotion ? 0 : t * 0.03;

      renderer.render(scene, camera);
    }

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      renderer.dispose();
      coreSphereGeo.dispose();
      coreSphereMat.dispose();
      coreShellGeo.dispose();
      coreShellMat.dispose();
      haloGeo.dispose();
      haloMat.dispose();
      spineGeo.dispose();
      spineMat.dispose();
      podGeo.dispose();
      podGlowGeo.dispose();
      pulseGeo.dispose();
      outerNodeGeo.dispose();
      outerNodeMat.dispose();
      outerLinkMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      pods.forEach((pod) => {
        pod.mat.dispose();
        pod.line.geometry.dispose();
        pod.lineMat.dispose();
        pod.pulseMat.dispose();
      });
    };
  }, [progressRef, reducedMotion]);

  const stageLabels: Record<0 | 1 | 2, { badge: string; caption: string }> = {
    0: {
      badge: "01 · FRAGMENTED RECORDS",
      caption: "Isolated providers holding separate pieces of one patient story",
    },
    1: {
      badge: "02 · CONNECTED TIMELINE",
      caption: "Longitudinal history unified around a single living patient chart",
    },
    2: {
      badge: "03 · CONNECTED FUTURE",
      caption: "Hospitals, clinicians, and patients linked by continuous care",
    },
  };

  return (
    <div className={`gv-stage-card stage-${activeStage}`}>
      <div className="gv-stage-header">
        <span className="gv-stage-badge">{stageLabels[activeStage].badge}</span>
        <span className="gv-stage-caption">{stageLabels[activeStage].caption}</span>
      </div>

      {fallback ? (
        <div className="gv-fallback" aria-hidden="true">
          <div className="gv-fallback-core" />
          <div className="gv-fallback-orbit" />
        </div>
      ) : (
        <div ref={mountRef} className="gv-canvas" aria-hidden="true" />
      )}

      <div className="gv-record-chips" aria-label="Medical record categories">
        {RECORD_FRAGMENTS.map((label) => (
          <span
            key={label}
            className={`gv-record-chip ${activeStage === 0 ? "fragmented" : "connected"}`}
          >
            <span className="gv-chip-dot" aria-hidden="true" />
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
