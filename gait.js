import R from '@dimforge/rapier3d-compat'
const ready = R.init()
let tune, best, gen
function trial(config, genes, record = false) {
  const world = new R.World({ x: 0, y: -config.gravity, z: 0 })
  world.timestep = 1 / 60
  const fixed = world.createRigidBody(R.RigidBodyDesc.fixed())
  world.createCollider(
    R.ColliderDesc.cuboid(50, 0.1, 50).setTranslation(0, -0.1, 0),
    fixed,
  )
  function body(x, y, z, w, h, d) {
    const b = world.createRigidBody(
      R.RigidBodyDesc.dynamic().setTranslation(x, y, z),
    )
    world.createCollider(
      R.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setFriction(1.35),
      b,
    )
    return b
  }
  const len = config.length / 100
  const base = body(0, len + 0.3, 0, 1.25, 0.45, 0.72),
    parts = [base],
    joints = []
  for (let j = 0; j < config.pairs; j++)
    for (const z of [-0.49, 0.49]) {
      const x = config.pairs === 1 ? 0 : (j * 0.94) / (config.pairs - 1) - 0.47
      const leg = body(x, len / 2 + 0.09, z, 0.19, len, 0.18)
      parts.push(leg)
      const joint = world.createImpulseJoint(
        R.JointData.revolute(
          { x, y: -0.21, z },
          { x: 0, y: len / 2, z: 0 },
          { x: 0, y: 0, z: 1 },
        ),
        base,
        leg,
        true,
      )
      joint.setLimits(-config.angle * 0.0174533, config.angle * 0.0174533)
      joints.push(joint)
    }
  const frames = []
  let upright = 0,
    energy = 0
  for (let i = 0; i < 200; i++) {
    joints.forEach((joint, j) => {
      const angle =
        genes[j * 2] *
        Math.sin(
          i * (0.13 + genes.at(-1) * 0.075) + genes[j * 2 + 1] * Math.PI,
        ) *
        config.angle *
        0.0174533
      joint.configureMotorPosition(angle, config.power, 2)
      energy += Math.abs(angle)
    })
    world.step()
    const r = base.rotation()
    upright += 1 - 2 * (r.x * r.x + r.z * r.z)
    if (record && i % 2 === 0)
      frames.push(
        parts.map((p) => {
          const { x, y, z } = p.translation(),
            q = p.rotation()
          return [x, y, z, q.x, q.y, q.z, q.w]
        }),
      )
  }
  const { x, y, z } = base.translation()
  const fitness =
    x * config.forward +
    (config.balance * upright) / 200 -
    Math.abs(z) * 0.25 -
    energy * config.cost * 0.001
  world.free()
  return { fitness, x, frames, genes }
}
onmessage = async ({ data }) => {
  await ready
  if (data.config) {
    tune = data.config
    best = null
    gen = 0
  }
  const size = tune.pairs * 4 + 1
  for (let i = 0; i < 7; i++) {
    const genes = Array.from({ length: size }, (_, j) =>
      Math.min(
        1,
        Math.max(
          -1,
          best && i !== 0
            ? best.genes[j] + (Math.random() - 0.5) * 0.85
            : Math.random() * 2 - 1,
        ),
      ),
    )
    const result = trial(tune, genes)
    if (!best || result.fitness > best.fitness) best = result
  }
  postMessage({ ...trial(tune, best.genes, true), gen: ++gen })
}
