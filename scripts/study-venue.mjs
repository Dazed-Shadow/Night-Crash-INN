// One venue switch for viewer, films and offline race captures.
const venues={
  daytona:'Daytona Full Moon',
  vegas:'Vegas Phantom 400',
  bristol:'Bristol Blood Bowl',
  indy:'Brickyard Banshee',
  darlington:'Darlington Dread',
  talladega:'Talladega Tombstone',
  charlotte:'Charlotte Crypt 600'
}
export const stop=Object.keys(venues).find(id=>process.argv.includes('--'+id))??'daytona'
export const daytona=stop==='daytona',vegas=stop==='vegas',bristol=stop==='bristol',charlotte=stop==='charlotte',talladega=stop==='talladega'
export const indy=stop==='indy',darlington=stop==='darlington'
export const tour=indy||darlington
export const stations=indy?[192,538,720,907,1351,1695,1959,2115,2621,3159,3360,3913]:[93,290,407,520,845,991,1136,1262,1608,1842,1964,2269]
export const title=venues[stop]
export const out='reports/generation-ii/'+(daytona?'lap':stop)
