// Constructed examples for a decision puzzle. Nothing here is a measurement or a fitted model.
export const tests = [
  {name:'Solubility', question:'How much dissolves in water?', unit:'micromoles per liter', reference:5,
   pairs:[[24,26],[60,64],[8,9]], normal:[25,59,8.4], outlier:[1.5,4,120]},
  {name:'Plasma binding', question:'What percentage stays free in plasma?', unit:'% free', reference:2,
   pairs:[[6,6.4],[0.5,0.6],[2.8,3]], normal:[6.2,0.55,3.2], outlier:[0.4,8,0.2]},
  {name:'Liver clearance', question:'How quickly is a compound cleared in the liver model?', unit:'µL/min/mg', reference:10,
   pairs:[[12,13],[42,46],[3,3.4]], normal:[11,45,3.2], outlier:[160,2.5,48]}
]
export const names = ['N01','N02','N03','N04']
export function makeCase(index, variant=0) {
  const test = tests[index]
  const miss = ([1,0,2][index]+variant)%3
  const fault = (variant+index)%2 ? 'B':'A'
  const factor = (index===1 || variant%4>=2) ? 0.1 : 10
  const truth = test.normal.map((x,i)=>i===miss ? test.outlier[i] : x).concat(test.reference)
  return { ...test, miss, fault, factor, truth }
}
export function scan(trial, i, station) {
  return {plate:names[i],station,start:0,end:10,i,
    value:Number((trial.truth[i]*(station===trial.fault?trial.factor:1)).toPrecision(8))}
}
// A fixed teaching strategy uses only the reference and observed readings.
export function nextScan(trial, logs) {
  if (!logs.length) return scan(trial,3,'A')
  const good = logs[0].value === trial.reference ? 'A' : 'B'
  return scan(trial,logs.length-1,good)
}
export function bigMiss([a,b],v){
  return Math.min(a,b) >= v*10 || Math.max(a,b)*10 <= v
}
