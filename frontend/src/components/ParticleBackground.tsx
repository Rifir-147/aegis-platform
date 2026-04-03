import { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

/* ============================================
   Minimalist Topographical / Fluid Nodes
   Inspired by sanrita.ca / fluid.glass
   ============================================ */

function Particles({ count = 80 }: { count?: number }) {
  const mesh = useRef<THREE.Points>(null);
  const lines = useRef<THREE.LineSegments>(null);

  const particles = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 20;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 12;
      // Keep depth very shallow for a "flat" screen-glass effect
      positions[i * 3 + 2] = (Math.random() - 0.5) * 2;

      velocities[i * 3] = (Math.random() - 0.5) * 0.003;
      velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.003;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.001;
    }

    return { positions, velocities };
  }, [count]);

  useFrame(() => {
    if (!mesh.current) return;

    const pos = mesh.current.geometry.attributes.position.array as Float32Array;

    for (let i = 0; i < count; i++) {
      pos[i * 3] += particles.velocities[i * 3];
      pos[i * 3 + 1] += particles.velocities[i * 3 + 1];
      pos[i * 3 + 2] += particles.velocities[i * 3 + 2];

      if (Math.abs(pos[i * 3]) > 12) particles.velocities[i * 3] *= -1;
      if (Math.abs(pos[i * 3 + 1]) > 8) particles.velocities[i * 3 + 1] *= -1;
      if (Math.abs(pos[i * 3 + 2]) > 2) particles.velocities[i * 3 + 2] *= -1;
    }

    mesh.current.geometry.attributes.position.needsUpdate = true;

    if (lines.current) {
      const linePositions: number[] = [];
      const lineColors: number[] = [];
      const maxDist = 3.5;

      for (let i = 0; i < count; i++) {
        for (let j = i + 1; j < count; j++) {
          const dx = pos[i * 3] - pos[j * 3];
          const dy = pos[i * 3 + 1] - pos[j * 3 + 1];
          const dz = pos[i * 3 + 2] - pos[j * 3 + 2];
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

          if (dist < maxDist) {
            linePositions.push(
              pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2],
              pos[j * 3], pos[j * 3 + 1], pos[j * 3 + 2]
            );
            // Monochromatic thin lines
            const alpha = 1 - (dist / maxDist);
            const intensity = alpha * 0.15;
            lineColors.push(0, 0, 0, intensity, 0, 0, 0, intensity);
          }
        }
      }

      const lineGeom = lines.current.geometry;
      lineGeom.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(linePositions, 3)
      );
      lineGeom.setAttribute(
        "color",
        new THREE.Float32BufferAttribute(lineColors, 4)
      );
      lineGeom.computeBoundingSphere();
    }
  });

  return (
    <>
      <points ref={mesh}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={count}
            array={particles.positions}
            itemSize={3}
            args={[particles.positions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.03}
          color="#000000"
          transparent
          opacity={0.3}
          sizeAttenuation
        />
      </points>
      <lineSegments ref={lines}>
        <bufferGeometry />
        <lineBasicMaterial
          vertexColors
          transparent
          depthWrite={false}
        />
      </lineSegments>
    </>
  );
}

export default function ParticleBackground() {
  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "100vh",
        zIndex: 0,
        pointerEvents: "none",
        background: "radial-gradient(circle at center, #ffffff 0%, #f4f4f4 100%)",
      }}
    >
      <Canvas
        camera={{ position: [0, 0, 10], fov: 50 }}
        style={{ background: "transparent" }}
        gl={{ alpha: true, antialias: true }}
      >
        <Particles count={60} />
      </Canvas>
      {/* Heavy grain / noise overlay for texture */}
      <div 
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          opacity: 0.4,
          mixBlendMode: "multiply",
          pointerEvents: "none",
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`
        }} 
      />
    </div>
  );
}
