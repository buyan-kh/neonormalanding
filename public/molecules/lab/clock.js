// Each motion is periodic in this shared clock. Stagger jobs to keep the whole bench busy.
export const period=18000
export function phases(t){
 const cycle=n=>n-Math.floor(n)
 return {
  intake:cycle(3*t+.445), mixing:cycle(3*t+.66),
  plate:cycle(2*t+.25), profile:cycle(3*t+.28), queue:cycle(2*t+.525),
  graph:cycle(2*t+.61)
 }
}
export function activity({intake:a,plate:b,queue:c}){
 return [
   a<.195?'Checking barcodes':a<.42?'Gripping a vial':a<.686?'Separating a vial':a<.855?'Setting a vial aside':'Loading the next rack',
   b<.14?'Lifting a plate':b<.424?'Moving to second reader':b<.61?'Loading the first reader':b<.84?'Reading both plates':'Opening the lid',
   c<.226?'Comparing records':c<.43?'Picking a sample':c<.75?'Filling the next rack':'Returning for a sample'
 ]
}
