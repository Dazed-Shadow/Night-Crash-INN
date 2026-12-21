// One venue switch for viewer, films and offline race captures.
const venues={
  daytona:'Daytona Full Moon',
  vegas:'Vegas Phantom 400',
  bristol:'Bristol Blood Bowl',
  talladega:'Talladega Tombstone',
  charlotte:'Charlotte Crypt 600'
}
export const stop=Object.keys(venues).find(id=>process.argv.includes('--'+id))??'daytona'
export const daytona=stop==='daytona',vegas=stop==='vegas',bristol=stop==='bristol',charlotte=stop==='charlotte',talladega=stop==='talladega'
export const title=venues[stop]
export const out='reports/generation-ii/'+(daytona?'lap':stop)
