"use client";
// Draws an engineering assembly from its component tree. Selection, hover, isolation, x-ray and
// hidden parts are React state; joints and the exploded view move every frame from refs, so a
// running simulation never re-renders the tree.
import { createContext, memo, useContext, useLayoutEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Euler, Quaternion, Vector3, type Group, type InstancedMesh } from "three";
import type { PartNode, V3 } from "@/data/mission-antariksh/assemblies/types";
import type { Library, Variant } from "./library";
import { setInstances } from "./mutate";

export type Drivers = MutableRefObject<Record<string, number>>;
export type Explode = MutableRefObject<{ k: number }>;

export const LibraryContext = createContext<Library | null>(null);
export const DriversContext = createContext<Drivers | null>(null);
export const ExplodeContext = createContext<Explode | null>(null);
/**
 * Explode offsets that replace the registry's own `explode` vectors (the hero's inspector pulls
 * one picked assembly apart this way). Nodes not in the map stay put while it is provided.
 */
export const ExplodeOffsetsContext = createContext<ReadonlyMap<string, V3> | null>(null);
export const ShadowsContext = createContext(false);
/** False inside subtrees that should receive but not cast shadows (the hangar shell under diffuse roof lighting). */
export const CastShadowContext = createContext(true);

export interface ViewState {
  selected: string | null;
  hovered: string | null;
  hidden: ReadonlySet<string>;
  isolate: string | null;
  /** Ancestors of the isolated node (they keep their transforms but draw as ghosts). */
  isolatePath: ReadonlySet<string>;
  xray: boolean;
  showInternal: boolean;
  /** Node IDs whose subtree is not drawn at all (e.g. a reference part in a placement). */
  skip?: ReadonlySet<string>;
  /** A subtree drawn with the faint hover tint (a scene's subject, as opposed to a user selection). */
  accent?: string | null;
  /**
   * Highest detail level drawn (decision HD5). Undefined draws everything (the Lab and studios);
   * a selected or isolated subtree is always drawn in full.
   */
  detail?: number;
}

export const DEFAULT_VIEW: ViewState = { selected: null, hovered: null, hidden: new Set(), isolate: null, isolatePath: new Set(), xray: false, showInternal: false };

export interface Pick {
  onPick?: (id: string, e: ThreeEvent<MouseEvent>) => void;
  onHover?: (id: string | null, e?: ThreeEvent<PointerEvent>) => void;
}

const ZERO: V3 = [0, 0, 0];

/** Applies `at`, `rot`, the exploded offset and the joint value every frame. Every part group is
 * named by its part ID so a viewer can find and frame it (`scene.getObjectByName`). */
function Joint({ node, children }: { node: PartNode; children: React.ReactNode }) {
  const ref = useRef<Group>(null);
  const drivers = useContext(DriversContext);
  const explode = useContext(ExplodeContext);
  const offsets = useContext(ExplodeOffsetsContext);
  const base = useMemo(() => new Quaternion().setFromEuler(new Euler(...(node.rot ?? ZERO))), [node.rot]);
  const tmp = useMemo(() => ({ q: new Quaternion(), axis: new Vector3(), p: new Vector3() }), []);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    const at = node.at ?? ZERO;
    const k = explode?.current.k ?? 0;
    const ex = offsets ? (offsets.get(node.id) ?? ZERO) : (node.explode ?? ZERO);
    tmp.p.set(at[0] + ex[0] * k, at[1] + ex[1] * k, at[2] + ex[2] * k);
    if (node.joint) {
      const j = node.joint;
      const value = (j.offset ?? 0) + (j.scale ?? 1) * (drivers?.current[j.driver] ?? 0);
      tmp.axis.set(...j.axis).normalize();
      if (j.kind === "revolute") {
        g.quaternion.copy(base).multiply(tmp.q.setFromAxisAngle(tmp.axis, value));
      } else {
        g.quaternion.copy(base);
        tmp.p.add(tmp.axis.applyQuaternion(base).multiplyScalar(value));
      }
    } else {
      g.quaternion.copy(base);
    }
    g.position.copy(tmp.p);
  });
  return (
    <group ref={ref} name={node.id}>
      {children}
    </group>
  );
}

/**
 * Fine features (bolt heads, fins, pins, LEDs) receive shadows but do not cast them: their shadows
 * are sub-pixel at hero distance, and the shadow pass would otherwise redraw every one (H6).
 */
const castsShadow = (node: PartNode) => !node.feature && (node.detail ?? 0) < 3;

function Instanced({ node, material, onPick, onHover }: { node: PartNode; material: import("three").Material } & Pick) {
  const lib = useContext(LibraryContext)!;
  const shadows = useContext(ShadowsContext);
  const cast = useContext(CastShadowContext);
  const ref = useRef<InstancedMesh>(null);
  const geometry = lib.geometry(node.shape!);
  const positions = node.instances as V3[];
  useLayoutEffect(() => {
    if (ref.current) setInstances(ref.current, positions, node.rot);
  }, [positions, node.rot]);
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, positions.length]}
      castShadow={shadows && cast && castsShadow(node)}
      receiveShadow={shadows}
      onClick={(e) => {
        if (!onPick || e.delta > 6) return;
        e.stopPropagation();
        onPick(node.id, e);
      }}
      onPointerOver={(e) => {
        if (!onHover) return;
        e.stopPropagation();
        onHover(node.id, e);
      }}
      onPointerOut={() => onHover?.(null)}
    />
  );
}

interface PartProps extends Pick {
  node: PartNode;
  state: ViewState;
  /** Inherited: inside the selected subtree, inside the isolated subtree, inside an internal group. */
  inSelected?: boolean;
  inIsolate?: boolean;
  inInternal?: boolean;
  inAccent?: boolean;
}

export const PartView = memo(function PartView({ node, state, inSelected = false, inIsolate = false, inInternal = false, inAccent = false, onPick, onHover }: PartProps) {
  const lib = useContext(LibraryContext)!;
  const shadows = useContext(ShadowsContext);
  const cast = useContext(CastShadowContext);
  const explodeOffsets = useContext(ExplodeOffsetsContext);
  if (state.hidden.has(node.id) || state.skip?.has(node.id)) return null;
  const selected = inSelected || state.selected === node.id;
  const isolated = inIsolate || state.isolate === node.id;
  const internal = inInternal || !!node.internal;
  const accented = inAccent || (!!state.accent && state.accent === node.id);
  if (internal && !state.showInternal && !state.xray && !isolated && !selected && state.isolate === null) return null;
  if (state.detail !== undefined && (node.detail ?? 0) > state.detail && !selected && !isolated) return null;
  const variant: Variant = selected ? "highlight" : state.hovered === node.id || accented ? "hover" : state.isolate && !isolated ? "ghost" : state.xray && !internal ? "xray" : "base";
  const mesh =
    node.shape && node.mat ? (
      node.instances && node.instances.length > 0 ? (
        <Instanced node={node} material={lib.material(node.mat, variant)} onPick={onPick} onHover={onHover} />
      ) : (
        <mesh
          geometry={lib.geometry(node.shape)}
          material={lib.material(node.mat, variant, node.shape.kind === "lathe" || (node.shape.kind === "cyl" && !!node.shape.open))}
          castShadow={shadows && cast && castsShadow(node)}
          receiveShadow={shadows}
          onClick={(e) => {
            if (!onPick || e.delta > 6) return;
            e.stopPropagation();
            onPick(node.id, e);
          }}
          onPointerOver={(e) => {
            if (!onHover) return;
            e.stopPropagation();
            onHover(node.id, e);
          }}
          onPointerOut={() => onHover?.(null)}
        />
      )
    ) : null;
  const kids = (node.children ?? []).map((c) => <PartView key={c.id} node={c} state={state} inSelected={selected} inIsolate={isolated} inInternal={internal} inAccent={accented} onPick={onPick} onHover={onHover} />);
  // Instanced parts carry their rotation per instance; everything else rotates as a group.
  const isInstanced = !!(node.instances && node.instances.length > 0);
  if (node.joint || (explodeOffsets ? explodeOffsets.has(node.id) : node.explode)) {
    const n = isInstanced ? { ...node, rot: undefined } : node;
    return (
      <Joint node={n}>
        {mesh}
        {kids}
      </Joint>
    );
  }
  return (
    <group name={node.id} position={node.at} rotation={isInstanced ? undefined : node.rot}>
      {mesh}
      {kids}
    </group>
  );
});
