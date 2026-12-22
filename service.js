// Wet, folded maintenance face. Retain the guide wall and walking gap: the
// highest protrusion is at x=4.716 m (camera limit x=4.78, near plane .05 m).
export function outfall({box,cyl,tube,art,col,capMetal,metal,skin,oldBronze,fasciaPetrol,oxCab,
  weatherCheek,fasciaTrace,underIron,black,cream,signRed,iron,edgeOxide}){
 const siding=metal(0x66726c,.69,.18)
 siding.userData.finish='facadeEnamel'
 const river=metal(0x535b56,.56,.37)
 river.userData.finish='trimMetal'
 // Light-absorbing folded edges break the regular row of silver fenceposts.
 for(let i=0;i<31;i++){
  const z=-4.154-i*.189
  const seam=(i%5===0)
  box(4.516,1.885,z,seam?.032:.022,3.34,seam?.029:.021,seam?river:siding)
  if(seam)for(const y of [.42,1.82,3.39])cyl(4.542,y,z,.011,.02,oldBronze).rotation.z=1.5708
 }
 for(let i=0;i<6;i++){
  const z=-4.56-i*.95
  box(4.55,.264,z,.042,.144,.947,i===4?fasciaPetrol:oxCab)
  box(4.564,.345,z,.032,.016,.945,river)
  box(4.568,3.522,z,.058,.12,.95,weatherCheek)
  for(const v of [-.38,.38])cyl(4.576,.27,z+v,.009,.013,oldBronze).rotation.z=1.5708
 }
 // Louvered extract with folded drip edge, dark blind pocket and old turned screws.
 const u=-6.26,y=2.47
 box(4.552,y,u,.043,1.02,1.25,black,.019)
 box(4.583,y,u,.053,.944,1.171,underIron,.009)
 for(let j=0;j<8;j++){
   const l=y-.348+j*.097
   box(4.604,l,u,.076,.02,1.071,j===1?fasciaTrace:river).rotation.z=-.52
   box(4.635,l-.026,u,.008,.026,1.075,j===1?oldBronze:capMetal)
 }
 for(const s of [-1,1]){
  box(4.606,y,u+s*.562,.083,.959,.055,siding,.004)
  box(4.606,y+s*.439,u,.083,.052,1.126,siding,.004)
  for(const a of [-1,1])cyl(4.652,y+s*.438,u+a*.554,.012,.015,oldBronze).rotation.z=1.5708
 }
 box(4.6,y+.519,u,.192,.02,1.322,weatherCheek).rotation.z=-.16
 box(4.695,y+.487,u,.018,.043,1.322,river)
 // Jointed gutter and a single patched branch, all recessed behind the boundary.
 for(const z of [-4.53,-9.37]){
  cyl(4.603,1.855,z,.047,3.28,river)
  for(const h of [.25,.312,1.013,1.047,2.952,2.991,3.42])cyl(4.603,h,z,.055,.018,oldBronze)
  for(const h of [.48,1.905,3.26]){
   box(4.579,h,z,.071,.046,.169,weatherCheek,.004)
   cyl(4.603,h,z,.052,.037,oxCab)
   for(const s of [-1,1])cyl(4.62,h,z+s*.069,.008,.022,fasciaTrace).rotation.z=1.5708
  }
  tube([[4.603,.235,z],[4.603,.16,z],[4.634,.118,z],[4.674,.102,z]],.047,river)
  cyl(4.674,.102,z,.042,.009,black).rotation.z=Math.PI*.5
 }
 // Rain streaks run below the louvres and the old conduit, never across a world-space seam.
 const plate=art(4.638,y-.525,u+.39,.245,.075,(a,w,h)=>{
  a.fillStyle='#99886a';a.fillRect(0,0,w,h)
  a.fillStyle='#473b2f';a.fillRect(.003,.003,w-.006,h-.006)
  a.fillStyle='#d0ba8c';a.font='bold .02px Menlo';a.textAlign='center'
  a.fillText('NF   /   03',w*.5,h*.41,w*.79)
  for(let i=0;i<15;i++)a.fillRect(.03+i*.012,h*.61,i%4===0?.005:.0016,h*.21)
 },col(.41,.378,.293),384)
 plate.rotation.y=Math.PI*.5
 box(4.569,y-.525,u+.39,.124,.081,.252,oldBronze,.003)
 tube([[4.562,1.93,u-.44],[4.561,1.76,u-.46],[4.557,1.673,u-.696],[4.56,1.68,-8.02],[4.555,1.55,-8.22],[4.555,.48,-8.22]],.014,fasciaTrace)
 for(const z of [-6.94,-7.48,-8.018])box(4.563,1.673,z,.044,.067,.023,edgeOxide)
}
