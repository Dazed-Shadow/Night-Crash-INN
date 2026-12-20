// All gameplay checks use the actual portable edition in offline Chrome.
for(const suite of ['standalone','desktop','flow','portrait-offline','tour-offline','radio-offline','perf']){
  console.log('Checking '+suite)
  await import('./'+suite+'.mjs')
}
