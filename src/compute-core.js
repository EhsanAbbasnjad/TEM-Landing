import { Vector3 } from 'three';

export async function loadComputeCore(loader) {
  const { scene: group } = await loader.loadAsync(import.meta.env.BASE_URL + 'art/tem-compute-core.glb');
  const signalContacts = ['signal-left', 'signal-center', 'signal-right'].map(name =>
    group.worldToLocal(group.getObjectByName(name).getWorldPosition(new Vector3()))
  );
  group.scale.setScalar(.99);
  group.visible = false;

  function update(visible, time) {
    group.visible = visible;
    if (!group.visible) return;
    group.rotation.set(-.98 + .031 * Math.sin(time * .54), .11, -.48 + .025 * Math.sin(time * .43));
  }

  return { group, signalContacts, update };
}
