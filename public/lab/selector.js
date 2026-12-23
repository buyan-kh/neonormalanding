// One bounded T2 policy in the browser. Public training outcomes live at the
// leaves of a two-choice tree. Only the chosen branches update the regressors.
const width = 16
const zero = () => Array(width).fill(0)
const prior = () => zero().map((_, i) => Number(i === 1))
const dot = (x, y) => x.reduce((s, v, i) => s + v * y[i], 0)

// Fit both ridge regressions via Cholesky. The identity prior makes G positive definite.
function solve(gram, rhs) {
  const l = Array.from({ length: width }, zero)
  for (let i = 0; i < width; i++) {
    for (let j = 0; j <= i; j++) {
      let v = gram[i][j]
      for (let k = 0; k < j; k++) v -= l[i][k] * l[j][k]
      l[i][j] = i === j ? Math.sqrt(v) : v / l[j][j]
    }
  }
  return rhs.map((b) => {
    const x = zero()
    for (let i = 0; i < width; i++) x[i] = (b[i] - dot(l[i], x)) / l[i][i]
    for (let i = width - 1; i >= 0; i--) {
      let t = x[i]
      for (let j = i + 1; j < width; j++) t -= l[j][i] * x[j]
      x[i] = t / l[i][i]
      if (!Number.isFinite(x[i])) throw Error('Invalid feature weight')
    }
    return x
  })
}
function choose(source, world, weights, exploration) {
  const steps = []
  let active = world.base
  for (let i = 0; i < 2; i++) {
    const options = i === 0 ? world.first : world.then[steps[0].name]
    const names = source.families.filter((name) => Object.hasOwn(options, name))
    const candidates = names.map((name) => {
      const [rms, peak] = options[name]
      const n = source.widths[source.families.indexOf(name)]
      const x = [
        1,
        rms,
        rms * rms,
        peak,
        n / 8,
        rms * rms * n,
        active / world.base,
        i,
        ...source.families.map((f) => Number(name === f)),
      ]
      return { name, x, score: dot(x, weights) }
    })
    const action = exploration?.[i]
    const explored = Number.isInteger(action)
    const selected = explored ? candidates[action] : candidates.reduce((a, b) => (a.score >= b.score ? a : b))
    const validation = options[selected.name][2]
    const accepted = validation <= 0.99 * active
    const reward = 1 - validation / active
    if (accepted) active = validation
    steps.push({ ...selected, validation, reward, explored, accepted, active, candidates })
  }
  return steps
}
export function workshop(source) {
  if (source.schema !== 'optical-workshop-1' || source.course.length !== 256 || source.practice.length !== 16)
    throw Error('Invalid practice material')
  let gram, rhs
  const trace = [],
    points = []
  function reset() {
    gram = Array.from({ length: width }, (_, i) => zero().map((_, j) => Number(i === j)))
    rhs = [prior(), prior()]
    trace.length = 0
    points.length = 0
    points.push([prior(), prior(), prior()])
  }
  function step() {
    const i = trace.length
    if (i >= source.course.length) throw Error('Course complete')
    const tree = source.course[i]
    const moves = choose(source, tree, points[i][1], tree.explore)
    moves.forEach(({ x, reward }, index) => {
      for (let j = 0; j < width; j++) {
        for (let k = 0; k < width; k++) gram[j][k] += x[j] * x[k]
        rhs[0][j] += x[j] * reward
        rhs[1][j] += x[j] * moves[1 - index].reward
      }
    })
    points.push([prior(), ...solve(gram, rhs)])
    trace.push(moves)
  }
  function test(n, index) {
    if (!points[n] || !source.practice[index]) throw Error('Choose an available checkpoint and example')
    return points[n].map((w) => choose(source, source.practice[index], w))
  }
  reset()
  return { step, reset, trace, points, test }
}
