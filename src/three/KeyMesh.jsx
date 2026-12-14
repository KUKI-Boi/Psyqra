import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import gsap from 'gsap'
import { KEY_TRAVEL } from './keyboardLayout'

// Rounded perimeter rings form the skirt, rolled shoulder and dished touch surface.
function sculpt(width, depth, height, space) {
  const vertices = [], indices = [], uv = [], colors = []
  const rings = [
    [.025, 0, .22], [0, .035, .33], [.006, .09, .38],
    [.077, height-.06, .58], [.09, height-.022, .85], [.124, height, 1],
    [.15, height, 1], [.21, height-.017, .98], [.28, height-.029, .96],
    [.36, height-.035, .96]
  ]
  const n = 24
  rings.forEach(([inset, y, shade], r) => {
    const radius = Math.min(.095, depth/2-inset)
    for (let i=0; i<n; i++) {
      const corner = Math.floor(i/6)
      const angle = (corner + i%6/5)*Math.PI/2
      const x = (corner===0 || corner===3 ? 1 : -1)*(width/2-inset-radius)+radius*Math.cos(angle)
      const z = (corner<2 ? 1 : -1)*(depth/2-inset-radius)+radius*Math.sin(angle)
      vertices.push(x, (space && r>5 ? 2*height-y : y)-height/2, z)
      colors.push(shade,shade,shade)
      uv.push(.5+x/width,.5-z/depth)
      const a = r*n+i, b = r*n+(i+1)%n
      if (r) indices.push(a-n,a,b,b,b-n,a-n)
    }
  })
  const end = (rings.length-1)*n
  for (let i=1;i<n-1;i++) indices.push(end,end+i+1,end+i,0,i,i+1)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3))
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

function legend(id, label, width, depth, row, accent) {
  const canvas = document.createElement('canvas')
  const logicalWidth = 192 * width / depth
  const scale = label ? 2 : .25
  canvas.width = Math.ceil(logicalWidth * scale)
  canvas.height = 192 * scale
  const ctx = canvas.getContext('2d')
  ctx.scale(canvas.width / logicalWidth, scale)
  const special = id==='Escape' || id==='Enter'
  const light = (row>0 && width<1 || id==='Space')
  ctx.fillStyle = special ? accent : light ? '#c8cbe0' : '#424563'
  ctx.fillRect(0,0,logicalWidth,192)
  ctx.fillStyle = light ? '#202338' : '#ffffff'
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  ctx.font = '600 '+(label.length===1 ? 65 : label.length===2 ? 50 : 39)+'px Segoe UI, Arial'
  ctx.fillText(label,logicalWidth/2,96,logicalWidth-48)
  if (id==='KeyF'||id==='KeyJ') ctx.fillRect(logicalWidth/2-16,137,32,5)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 16
  return map
}

export default function KeyMesh({ keyId, position, width, height, depth, pressedKeys,
  accentColor, label, registerKeyRef, onPress }) {
  const groupRef = useRef()
  const keycapRef = useRef()
  const travel = useRef()
  const wasDown = useRef(false)
  const geometry = useMemo(()=>sculpt(width,depth,height,keyId==='Space'),[width,depth,height,keyId])
  const map = useMemo(()=>legend(keyId,label,width,depth,position.row,accentColor),
    [keyId,label,width,depth,position.row,accentColor])
  useEffect(()=>()=>map.dispose(),[map])
  useEffect(()=>{
    registerKeyRef?.(keyId,{groupRef,keycapRef,position})
    const moving = travel.current.position, material = keycapRef.current
    return ()=>gsap.killTweensOf([moving,material])
  },[keyId,position,registerKeyRef])

  useFrame(()=>{
    const down = pressedKeys.has(keyId)
    if (down===wasDown.current) return
    wasDown.current = down
    gsap.to(travel.current.position,{y:down ? -KEY_TRAVEL : 0, duration:down ? .045 : .26,
      ease:down ? 'power3.out' : 'elastic.out(1,0.48)',overwrite:true})
    gsap.to(keycapRef.current,{emissiveIntensity:down ? 1.3 : 0,duration:down ? .045 : .32,overwrite:true})
  })

  return <group ref={groupRef} position={[position.x,position.y,position.z]}
    onPointerDown={onPress && (event=>{
      event.stopPropagation()
      if(event.button===0) onPress(keyId,event.pointerId)
    })}>

    <mesh ref={travel} geometry={geometry} rotation-x={[-.11,-.09,-.045,0,.055,.09][position.row]}>
      <meshStandardMaterial ref={keycapRef} map={map} vertexColors roughness={.68}
        emissive={accentColor} emissiveIntensity={0}/>
    </mesh>
  </group>
}
